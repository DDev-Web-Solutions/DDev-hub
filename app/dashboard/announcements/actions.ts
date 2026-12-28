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

export async function createAnnouncement(formData: FormData) {
  const { supabase, member } = await getCaller();
  if (!member || !["owner", "co_founder", "lead"].includes(member.role)) {
    return { error: "Only owners, co-founders, and leads can post updates." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const isPinned = formData.get("is_pinned") === "on";
  const selectedTags = formData
    .getAll("tags")
    .map((t) => String(t).trim().toLowerCase())
    .filter(Boolean);

  if (!title || !body) return { error: "Title and message are required." };

  const { error } = await supabase.from("announcements").insert({
    title,
    body,
    target_tags: selectedTags.length ? selectedTags : ["all"],
    is_pinned: isPinned,
    created_by: member.id,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard/announcements");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteAnnouncement(id: string) {
  const { supabase, member } = await getCaller();
  if (!member || !["owner", "co_founder", "lead"].includes(member.role)) {
    return { error: "Not authorized." };
  }

  const { error } = await supabase.from("announcements").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/dashboard/announcements");
  return { success: true };
}