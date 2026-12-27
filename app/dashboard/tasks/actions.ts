"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function getCaller() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) return { supabase, member: null };

  const { data: member } = await supabase
    .from("team_members")
    .select("id, role")
    .eq("email", user.email)
    .eq("is_active", true)
    .single();

  return { supabase, member };
}

export async function createTask(formData: FormData) {
  const { supabase, member } = await getCaller();
  if (!member || !["owner", "co_founder", "lead"].includes(member.role)) {
    return { error: "Only leads, co-founders, and owners can create tasks." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const project = String(formData.get("project") ?? "APTA").trim();
  const priority = String(formData.get("priority") ?? "medium");
  const assigneeId = String(formData.get("assignee_id") ?? "") || null;
  const dueDate = String(formData.get("due_date") ?? "") || null;
  const docUrl = String(formData.get("doc_url") ?? "").trim() || null;

  if (!title) return { error: "Task title is required." };

  const { error } = await supabase.from("tasks").insert({
    title,
    description,
    project,
    priority,
    status: "todo",
    assignee_id: assigneeId,
    created_by: member.id,
    due_date: dueDate,
    doc_url: docUrl,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateTaskStatus(taskId: string, status: string) {
  const { supabase, member } = await getCaller();
  if (!member) return { error: "Not authenticated." };

  const { error } = await supabase
    .from("tasks")
    .update({ status })
    .eq("id", taskId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteTask(taskId: string) {
  const { supabase, member } = await getCaller();
  if (!member || !["owner", "co_founder"].includes(member.role)) {
    return { error: "Only owners and co-founders can delete tasks." };
  }

  const { error } = await supabase.from("tasks").delete().eq("id", taskId);
  if (error) return { error: error.message };

  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
  return { success: true };
}