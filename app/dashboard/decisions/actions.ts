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

export async function createDecision(formData: FormData) {
  const { supabase, member } = await getCaller();
  if (!member || !["owner", "co_founder", "lead"].includes(member.role)) {
    return { error: "Only leads, co-founders, and owners can log decisions." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const decision = String(formData.get("decision") ?? "").trim();
  const reasoning = String(formData.get("reasoning") ?? "").trim();
  const category = String(formData.get("category") ?? "Product").trim();

  if (!title || !decision || !reasoning) {
    return { error: "Title, decision, and reasoning are required." };
  }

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