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

export async function createMeeting(formData: FormData) {
  const { supabase, member } = await getCaller();
  if (!member || !["owner", "co_founder", "lead"].includes(member.role)) {
    return { error: "Only leads, co-founders, and owners can schedule meetings." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const scheduledAt = String(formData.get("scheduled_at") ?? "");
  const meetUrl = String(formData.get("meet_url") ?? "").trim() || null;
  const notesUrl = String(formData.get("notes_url") ?? "").trim() || null;

  if (!title || !scheduledAt) {
    return { error: "Title and date/time are required." };
  }

  const { error } = await supabase.from("meetings").insert({
    title,
    scheduled_at: new Date(scheduledAt).toISOString(),
    meet_url: meetUrl,
    notes_url: notesUrl,
    created_by: member.id,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard/meetings");
  return { success: true };
}

export async function deleteMeeting(id: string) {
  const { supabase, member } = await getCaller();
  if (!member || !["owner", "co_founder", "lead"].includes(member.role)) {
    return { error: "Not authorized to delete meetings." };
  }

  const { error } = await supabase.from("meetings").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/dashboard/meetings");
  return { success: true };
}