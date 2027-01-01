"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  sendEmail,
  taskAssignedEmail,
  taskReviewedEmail,
} from "@/lib/email";
import {
  buildBranchName,
  buildTaskCodePrefix,
  createGitHubBranch,
  slugify,
} from "@/lib/github";

const MAX_DESCRIPTION_WORDS = 50;

const ROLE_RANK: Record<string, number> = {
  intern: 1,
  member: 2,
  lead: 3,
  co_founder: 4,
  owner: 5,
};

function normalizeRole(role?: string | null) {
  return role?.trim().toLowerCase() ?? "";
}

function canReviewTask(
  currentMember: { id: string; role: string },
  creator: { id: string; role: string } | null
) {
  const myRole = normalizeRole(currentMember.role);
  if (!creator) {
    return myRole === "owner" || myRole === "co_founder";
  }
  if (currentMember.id === creator.id) return true;
  const myRank = ROLE_RANK[myRole] ?? 0;
  const creatorRank = ROLE_RANK[normalizeRole(creator.role)] ?? 0;
  return myRank > creatorRank;
}

async function getCurrentMember() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return null;

  const { data: member } = await supabase
    .from("team_members")
    .select("id, role, full_name")
    .eq("email", user.email)
    .eq("is_active", true)
    .single();

  return member;
}

export async function createTask(formData: FormData) {
  const member = await getCurrentMember();
  if (!member) return { error: "Unauthorized" };

  if (!["owner", "co_founder", "lead"].includes(normalizeRole(member.role))) {
    return { error: "You do not have permission to create tasks." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const project = String(formData.get("project") ?? "").trim();
  const assigneeIdRaw = String(formData.get("assignee_id") ?? "").trim();
  const priority = String(formData.get("priority") ?? "").trim();
  const dueDateRaw = String(formData.get("due_date") ?? "").trim();
  const docUrlRaw = String(formData.get("doc_url") ?? "").trim();
  const isCodingTask = String(formData.get("is_coding_task") ?? "") === "true";
  const moduleNameRaw = String(formData.get("module_name") ?? "").trim();
  const githubRepoRaw = String(formData.get("github_repo") ?? "").trim();

  if (!title) {
    return { error: "Task title is required." };
  }

  if (!project) {
    return { error: "Project name is required." };
  }

  if (isCodingTask && !moduleNameRaw) {
    return { error: "Module name is required for coding tasks." };
  }

  if (isCodingTask && !githubRepoRaw) {
    return { error: "Please select a GitHub repository for this coding task." };
  }

  if (!description) {
    return { error: "Task description is required." };
  }

  const wordCount = description ? description.split(/\s+/).length : 0;
  if (wordCount > MAX_DESCRIPTION_WORDS) {
    return {
      error: `Description cannot exceed ${MAX_DESCRIPTION_WORDS} words (currently ${wordCount}).`,
    };
  }

  if (!assigneeIdRaw) {
    return { error: "Please select an assignee." };
  }

  if (!priority) {
    return { error: "Please select a priority." };
  }

  if (!dueDateRaw) {
    return { error: "Due date is required." };
  }

  const admin = createAdminClient();

  // Generate sequential yearly task_code (e.g., APTA-270001)
  const prefix = buildTaskCodePrefix(project);
  const { data: taskCodeData, error: codeError } = await admin.rpc(
    "next_task_code",
    { p_prefix: prefix }
  );

  if (codeError || !taskCodeData) {
    console.error("[createTask next_task_code]", codeError?.message);
    return { error: "Could not generate a unique task code." };
  }

  const taskCode = String(taskCodeData);

  const { error } = await admin.from("tasks").insert({
    title,
    description,
    project,
    status: "todo",
    priority,
    assignee_id: assigneeIdRaw,
    due_date: dueDateRaw,
    doc_url: docUrlRaw || null,
    created_by: member.id,
    is_coding_task: isCodingTask,
    module_name: isCodingTask ? slugify(moduleNameRaw) : null,
    github_repo: isCodingTask ? githubRepoRaw : null,
    task_code: taskCode,
    github_pr_status: "none",
  });

  if (error) return { error: error.message };

  // Notify assigned user
  const { data: assignee } = await admin
    .from("team_members")
    .select("email")
    .eq("id", assigneeIdRaw)
    .single();

  if (assignee?.email) {
    const { subject, html } = taskAssignedEmail({
      title,
      project,
      assignedBy: member.full_name,
      dueDate: dueDateRaw,
      priority,
    });
    await sendEmail({ to: assignee.email, subject, html });
  }

  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteTask(taskId: string) {
  const member = await getCurrentMember();
  if (!member) return { error: "Unauthorized" };

  if (!["owner", "co_founder"].includes(normalizeRole(member.role))) {
    return { error: "Only owners and co-founders can delete tasks." };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("tasks").delete().eq("id", taskId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/decisions");
  return { success: true };
}

// 1. Assignee-only one-step forward transition
export async function advanceTaskStatus(
  taskId: string,
  reviewComment?: string
) {
  const member = await getCurrentMember();
  if (!member) return { error: "Unauthorized" };

  const admin = createAdminClient();
  const { data: task, error: fetchError } = await admin
    .from("tasks")
    .select(
      "id, status, project, assignee_id, is_coding_task, module_name, task_code, github_repo, github_branch"
    )
    .eq("id", taskId)
    .single();

  if (fetchError || !task) return { error: "Task not found" };

  if (task.assignee_id !== member.id) {
    return { error: "Only the assigned member can advance this task status." };
  }

  const nextMap: Record<string, string> = {
    todo: "in_progress",
    in_progress: "review",
    redo: "in_progress",
  };

  const nextStatus = nextMap[task.status];
  if (!nextStatus) {
    return { error: "This task is waiting for review or already completed." };
  }

  const updatePayload: {
    status: string;
    review_comment?: string | null;
    github_branch?: string | null;
  } = {
    status: nextStatus,
  };

  if (nextStatus === "review") {
    const trimmed = reviewComment?.trim() ?? "";
    if (!trimmed) {
      return {
        error: "Please add a short comment before submitting for review.",
      };
    }
    updatePayload.review_comment = trimmed;
  }

  // Auto-create GitHub branch for coding tasks when moved to in_progress
  let branchNoteBody: string | null = null;
  if (
    nextStatus === "in_progress" &&
    task.is_coding_task &&
    !task.github_branch
  ) {
    const firstName = member.full_name?.trim().split(/\s+/)[0] || "dev";
    const fallbackCode = task.task_code || task.id.slice(0, 8).toUpperCase();
    const branchName = buildBranchName(
      task.module_name,
      fallbackCode,
      firstName
    );
    const targetRepo = task.github_repo || task.project;

    const ghRes = await createGitHubBranch(targetRepo, branchName);
    updatePayload.github_branch = branchName;

    if (ghRes.ok) {
      branchNoteBody = `GitHub branch ready in ${targetRepo}: ${branchName}${
        ghRes.alreadyExists ? " (already existed on GitHub)" : " (auto-created)"
      }`;
    } else {
      branchNoteBody = `Auto branch creation failed in ${targetRepo} (${ghRes.reason}). Please check if "${branchName}" already exists on GitHub; if not, create it manually using this exact name.`;
    }
  }

  const { error } = await admin
    .from("tasks")
    .update(updatePayload)
    .eq("id", taskId);

  if (error) return { error: error.message };

  // Log GitHub branch creation/fallback note
  if (branchNoteBody) {
    const { error: branchNoteError } = await admin.from("task_notes").insert({
      task_id: taskId,
      author_id: member.id,
      note_type: "comment",
      body: branchNoteBody,
    });
    if (branchNoteError) {
      console.error("[advanceTaskStatus branch note]", branchNoteError.message);
    }
  }

  // Log submission note in task_notes history
  if (nextStatus === "review" && updatePayload.review_comment) {
    const { error: noteError } = await admin.from("task_notes").insert({
      task_id: taskId,
      author_id: member.id,
      note_type: "submission",
      body: updatePayload.review_comment,
    });
    if (noteError) {
      console.error("[advanceTaskStatus task_notes insert]", noteError.message);
    }
  }

  // Auto-sync availability: Available -> Working when moving to In Progress
  if (nextStatus === "in_progress" && task.assignee_id) {
    await admin
      .from("team_members")
      .update({ availability_status: "working" })
      .eq("id", task.assignee_id)
      .eq("availability_status", "available");
  }

  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
  return { success: true, status: nextStatus };
}

// 2. Creator / higher-authority Accept (done) or Decline (redo)
export async function reviewTask(
  taskId: string,
  decision: "accept" | "decline",
  note?: string
) {
  const member = await getCurrentMember();
  if (!member) return { error: "Unauthorized" };

  const admin = createAdminClient();
  const { data: task, error: fetchError } = await admin
    .from("tasks")
    .select("id, title, status, created_by, assignee_id, redo_count")
    .eq("id", taskId)
    .single();

  if (fetchError || !task) return { error: "Task not found" };

  if (task.status !== "review") {
    return { error: "Only tasks in Review can be accepted or declined." };
  }

  let creator: { id: string; role: string } | null = null;
  if (task.created_by) {
    const { data } = await admin
      .from("team_members")
      .select("id, role")
      .eq("id", task.created_by)
      .single();
    creator = data;
  }

  if (!canReviewTask(member, creator)) {
    return {
      error: "Only the task creator or a higher authority can review this task.",
    };
  }

  const trimmedNote = note?.trim() ?? "";
  if (decision === "decline" && !trimmedNote) {
    return { error: "Please provide a reason before declining this task." };
  }

  const nextStatus = decision === "accept" ? "done" : "redo";
  const updatePayload: {
    status: string;
    completed_at?: string | null;
    redo_count?: number;
    review_comment?: string | null;
  } = {
    status: nextStatus,
  };

  if (decision === "accept") {
    updatePayload.completed_at = new Date().toISOString();
  } else {
    updatePayload.redo_count = (task.redo_count ?? 0) + 1;
    updatePayload.review_comment = trimmedNote;
  }

  const { error } = await admin
    .from("tasks")
    .update(updatePayload)
    .eq("id", taskId);

  if (error) return { error: error.message };

  // Log decline note in task_notes history
  if (decision === "decline" && trimmedNote) {
    const { error: noteError } = await admin.from("task_notes").insert({
      task_id: taskId,
      author_id: member.id,
      note_type: "decline",
      body: trimmedNote,
    });
    if (noteError) {
      console.error("[reviewTask task_notes insert]", noteError.message);
    }
  }

  // Auto-sync availability: Working -> Available when review is accepted and no redo
  if (decision === "accept" && task.assignee_id) {
    const { data: remainingActive } = await admin
      .from("tasks")
      .select("id")
      .eq("assignee_id", task.assignee_id)
      .in("status", ["in_progress", "redo"])
      .limit(1);

    if (!remainingActive || remainingActive.length === 0) {
      await admin
        .from("team_members")
        .update({ availability_status: "available" })
        .eq("id", task.assignee_id)
        .eq("availability_status", "working");
    }
  }

  // Notify assignee of accept/decline (+ decline note)
  if (task.assignee_id) {
    const { data: assignee } = await admin
      .from("team_members")
      .select("email")
      .eq("id", task.assignee_id)
      .single();

    if (assignee?.email) {
      const { subject, html } = taskReviewedEmail({
        title: task.title,
        decision,
        reviewerName: member.full_name,
        note: trimmedNote || undefined,
      });
      await sendEmail({ to: assignee.email, subject, html });
    }
  }

  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/decisions");
  return { success: true, status: nextStatus };
}