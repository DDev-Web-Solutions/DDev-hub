"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  sendEmail,
  taskAssignedEmail,
  taskReviewedEmail,
} from "@/lib/email";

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
  const project = String(formData.get("project") ?? "APTA").trim() || "APTA";
  const assigneeIdRaw = String(formData.get("assignee_id") ?? "").trim();
  const priority = String(formData.get("priority") ?? "medium").trim();
  const dueDateRaw = String(formData.get("due_date") ?? "").trim();
  const docUrlRaw = String(formData.get("doc_url") ?? "").trim();

  if (!title) {
    return { error: "Task title is required." };
  }

  const wordCount = description ? description.split(/\s+/).length : 0;
  if (wordCount > MAX_DESCRIPTION_WORDS) {
    return {
      error: `Description cannot exceed ${MAX_DESCRIPTION_WORDS} words (currently ${wordCount}).`,
    };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("tasks").insert({
    title,
    description: description || null,
    project,
    status: "todo",
    priority,
    assignee_id: assigneeIdRaw || null,
    due_date: dueDateRaw || null,
    doc_url: docUrlRaw || null,
    created_by: member.id,
  });

  if (error) return { error: error.message };

  // Notify assigned user
  if (assigneeIdRaw) {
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
        dueDate: dueDateRaw || null,
        priority,
      });
      await sendEmail({ to: assignee.email, subject, html });
    }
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
    .select("id, status, assignee_id")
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

  const updatePayload: { status: string; review_comment?: string | null } = {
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

  const { error } = await admin
    .from("tasks")
    .update(updatePayload)
    .eq("id", taskId);

  if (error) return { error: error.message };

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