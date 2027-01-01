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

export async function createInnovation(formData: FormData) {
  const { supabase, member } = await getCaller();
  if (!member) return { error: "Not authenticated." };

  const title = String(formData.get("title") ?? "").trim();
  const problem = String(formData.get("problem") ?? "").trim();
  const idea = String(formData.get("idea") ?? "").trim();
  const tagsRaw = String(formData.get("tags") ?? "").trim();
  const tags = tagsRaw
    ? tagsRaw
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
    : [];

  if (!title) return { error: "Title is required." };
  if (!problem) return { error: "Problem statement is required." };
  if (!idea) return { error: "Idea description is required." };
  if (tags.length === 0) {
    return { error: "Please add at least one tag." };
  }

  const { error } = await supabase.from("innovations").insert({
    title,
    problem,
    idea,
    tags,
    status: "open",
    created_by: member.id,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard/innovation");
  return { success: true };
}

export async function updateInnovationStatus(id: string, status: string) {
  const { supabase, member } = await getCaller();
  if (!member || !["owner", "co_founder", "lead"].includes(member.role)) {
    return { error: "Only leads, co-founders, and owners can change status." };
  }

  const { error } = await supabase
    .from("innovations")
    .update({ status })
    .eq("id", id);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/innovation");
  return { success: true };
}

export async function deleteInnovation(id: string) {
  const { supabase, member } = await getCaller();
  if (!member || !["owner", "co_founder"].includes(member.role)) {
    return { error: "Only owners and co-founders can delete ideas." };
  }

  const { error } = await supabase.from("innovations").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/dashboard/innovation");
  return { success: true };
}