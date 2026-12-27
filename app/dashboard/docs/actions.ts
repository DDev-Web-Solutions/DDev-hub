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

export async function createResource(formData: FormData) {
  const { supabase, member } = await getCaller();
  if (!member || !["owner", "co_founder", "lead"].includes(member.role)) {
    return { error: "Only leads, co-founders, and owners can add resources." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const category = String(formData.get("category") ?? "PRD").trim();
  const driveUrl = String(formData.get("drive_url") ?? "").trim();

  if (!title || !driveUrl) {
    return { error: "Title and Drive URL are required." };
  }

  const { error } = await supabase.from("resources").insert({
    title,
    category,
    drive_url: driveUrl,
    owner_id: member.id,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard/docs");
  return { success: true };
}

export async function deleteResource(id: string) {
  const { supabase, member } = await getCaller();
  if (!member || !["owner", "co_founder", "lead"].includes(member.role)) {
    return { error: "Not authorized to delete resources." };
  }

  const { error } = await supabase.from("resources").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/dashboard/docs");
  return { success: true };
}