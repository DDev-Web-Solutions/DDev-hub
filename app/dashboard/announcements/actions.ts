"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  announcementEmail,
  getMemberEmailsByTags,
  sendEmail,
} from "@/lib/email";

function normalizeRole(role?: string | null) {
  return role?.trim().toLowerCase() ?? "";
}

async function getCaller() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return { supabase, member: null };

  const { data: member } = await supabase
    .from("team_members")
    .select("id, role, full_name")
    .eq("email", user.email)
    .eq("is_active", true)
    .single();

  return { supabase, member };
}

export async function createAnnouncement(formData: FormData) {
  const { supabase, member } = await getCaller();
  if (
    !member ||
    !["owner", "co_founder", "lead"].includes(normalizeRole(member.role))
  ) {
    return { error: "Only owners, co-founders, and leads can post updates." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const isPinned = formData.get("is_pinned") === "on";
  const selectedTags = formData
    .getAll("tags")
    .map((t) => String(t).trim())
    .filter(Boolean);

  if (!title) return { error: "Title is required." };
  if (!body) return { error: "Message is required." };
  if (selectedTags.length === 0) {
    return { error: "Please select at least one target tag." };
  }

  const hasAll = selectedTags.some((t) => t.toLowerCase() === "all");
  const targetTags = hasAll ? ["all"] : selectedTags;

  const { error } = await supabase.from("announcements").insert({
    title,
    body,
    target_tags: targetTags,
    is_pinned: isPinned,
    created_by: member.id,
  });

  if (error) return { error: error.message };

  // Notify only members matching the selected tags (or all)
  const recipients = await getMemberEmailsByTags(targetTags);
  if (recipients.length > 0) {
    const { subject, html } = announcementEmail({
      title,
      body,
      announcedBy: member.full_name,
      tags: targetTags,
    });
    await sendEmail({ to: recipients, subject, html });
  }

  revalidatePath("/dashboard/announcements");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteAnnouncement(id: string) {
  const { supabase, member } = await getCaller();
  if (
    !member ||
    !["owner", "co_founder", "lead"].includes(normalizeRole(member.role))
  ) {
    return { error: "Not authorized." };
  }

  const { error } = await supabase.from("announcements").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/dashboard/announcements");
  revalidatePath("/dashboard");
  return { success: true };
}