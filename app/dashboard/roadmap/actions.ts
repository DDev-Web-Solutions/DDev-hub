"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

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

export async function createRoadmapItem(formData: FormData) {
  const member = await getCurrentMember();
  if (!member) return { error: "Unauthorized" };

  if (!["owner", "co_founder", "founder", "lead"].includes(member.role)) {
    return { error: "Only founders or leads can add roadmap items." };
  }

  const phase = String(formData.get("phase") ?? "").trim() || "Phase";
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const status = String(formData.get("status") ?? "pending").trim();
  const assigneeIdRaw = String(formData.get("assignee_id") ?? "").trim();
  const dueDateRaw = String(formData.get("due_date") ?? "").trim();
  const orderIndex = Number(formData.get("order_index") ?? 0);

  if (!title) return { error: "Milestone title is required." };

  const admin = createAdminClient();
  const { error } = await admin.from("roadmap_items").insert({
    project: "APTA by DDev",
    phase,
    title,
    description: description || null,
    status,
    order_index: Number.isFinite(orderIndex) ? orderIndex : 0,
    assignee_id: assigneeIdRaw || null,
    due_date: dueDateRaw || null,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard/roadmap");
  return { success: true };
}

export async function updateRoadmapItemStatus(
  itemId: string,
  nextStatus: "completed" | "in_progress" | "pending" | "blocked"
) {
  const member = await getCurrentMember();
  if (!member) return { error: "Unauthorized" };

  const admin = createAdminClient();
  const { data: item } = await admin
    .from("roadmap_items")
    .select("id, assignee_id")
    .eq("id", itemId)
    .single();

  if (!item) return { error: "Roadmap item not found." };

  const isPrivileged = ["owner", "co_founder", "founder", "lead"].includes(
    member.role
  );
  if (!isPrivileged && item.assignee_id !== member.id) {
    return { error: "You can only update milestones assigned to you." };
  }

  const { error } = await admin
    .from("roadmap_items")
    .update({ status: nextStatus, updated_at: new Date().toISOString() })
    .eq("id", itemId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/roadmap");
  return { success: true };
}

export async function deleteRoadmapItem(itemId: string) {
  const member = await getCurrentMember();
  if (!member) return { error: "Unauthorized" };

  if (!["owner", "co_founder", "founder"].includes(member.role)) {
    return { error: "Only founders can delete roadmap items." };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("roadmap_items").delete().eq("id", itemId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/roadmap");
  return { success: true };
}