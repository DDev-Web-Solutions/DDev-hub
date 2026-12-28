"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const ROLE_RANK: Record<string, number> = {
  intern: 1,
  member: 2,
  lead: 3,
  co_founder: 4,
  owner: 5,
};

function canReviewTask(
  currentMember: { id: string; role: string },
  creator: { id: string; role: string } | null
) {
  if (!creator) {
    return currentMember.role === "owner" || currentMember.role === "co_founder";
  }
  if (currentMember.id === creator.id) return true;
  const myRank = ROLE_RANK[currentMember.role] ?? 0;
  const creatorRank = ROLE_RANK[creator.role] ?? 0;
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

  if (!["owner", "co_founder", "lead"].includes(member.role)) {
    return { error: "You do not have permission to create tasks." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const project = String(formData.get("project") ?? "APTA").trim() || "APTA";
  const assigneeIdRaw = String(formData.get("assignee_id") ?? "").trim();
  const priority = String(formData.get("priority") ?? "medium").trim();
  const dueDateRaw = String(formData.get("due_date") ?? "").trim();
  const docUrlRaw = String(formData.get("doc_url") ?? "").trim();

  if (!title) {
    return { error: "Task title is required." };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("tasks").insert({
    title,
    project,
    status: "todo",
    priority,
    assignee_id: assigneeIdRaw || null,
    due_date: dueDateRaw || null,
    doc_url: docUrlRaw || null,
    created_by: member.id,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteTask(taskId: string) {
  const member = await getCurrentMember();
  if (!member) return { error: "Unauthorized" };

  if (!["owner", "co_founder"].includes(member.role)) {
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

  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
  return { success: true, status: nextStatus };
}

// 2. Creator / higher-authority Accept (done) or Decline (redo)
export async function reviewTask(
  taskId: string,
  decision: "accept" | "decline"
) {
  const member = await getCurrentMember();
  if (!member) return { error: "Unauthorized" };

  const admin = createAdminClient();
  const { data: task, error: fetchError } = await admin
    .from("tasks")
    .select("id, status, created_by")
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

  const nextStatus = decision === "accept" ? "done" : "redo";

  const { error } = await admin
    .from("tasks")
    .update({ status: nextStatus })
    .eq("id", taskId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/decisions");
  return { success: true, status: nextStatus };
}