"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_CATEGORIES = [
  "Product",
  "Engineering",
  "Security",
  "Design",
  "Operations",
];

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

export async function createDecision(formData: FormData) {
  const { supabase, member } = await getCaller();
  if (!member || !["owner", "co_founder", "lead"].includes(member.role)) {
    return { error: "Only leads, co-founders, and owners can log decisions." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const decision = String(formData.get("decision") ?? "").trim();
  const reasoning = String(formData.get("reasoning") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();

  if (!title) return { error: "Title is required." };
  if (!category || !ALLOWED_CATEGORIES.includes(category)) {
    return { error: "Please select a valid category." };
  }
  if (!decision) return { error: "Decision summary is required." };
  if (!reasoning) return { error: "Reasoning is required." };

  const { error } = await supabase.from("decisions").insert({
    title,
    decision,
    reasoning,
    category,
    approved_by: member.id,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard/decisions");
  return { success: true };
}

export async function deleteDecision(id: string) {
  const { supabase, member } = await getCaller();
  if (!member || !["owner", "co_founder", "lead"].includes(member.role)) {
    return { error: "Not authorized." };
  }

  const { error } = await supabase.from("decisions").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/dashboard/decisions");
  return { success: true };
}