"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  getMemberEmailsByTags,
  meetingScheduledEmail,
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

export async function createMeeting(formData: FormData) {
  const { supabase, member } = await getCaller();
  if (
    !member ||
    !["owner", "co_founder", "lead"].includes(normalizeRole(member.role))
  ) {
    return {
      error: "Only leads, co-founders, and owners can schedule meetings.",
    };
  }

  const title = String(formData.get("title") ?? "").trim();
  const scheduledAt = String(formData.get("scheduled_at") ?? "").trim();
  const meetUrl = String(formData.get("meet_url") ?? "").trim();
  const notesUrl = String(formData.get("notes_url") ?? "").trim() || null;
  const selectedTags = formData
    .getAll("tags")
    .map((t) => String(t).trim())
    .filter(Boolean);

  if (!title) {
    return { error: "Title is required." };
  }

  if (!scheduledAt) {
    return { error: "Date and time are required." };
  }

  if (!meetUrl) {
    return { error: "Google Meet link is required." };
  }

  if (selectedTags.length === 0) {
    return { error: "Please select at least one department / team tag." };
  }

  const hasAll = selectedTags.some((t) => t.toLowerCase() === "all");
  const targetTags = hasAll ? ["all"] : selectedTags;

  const parsedDate = new Date(scheduledAt);
  if (Number.isNaN(parsedDate.getTime())) {
    return { error: "Please provide a valid date and time." };
  }

  const isoScheduled = parsedDate.toISOString();

  const { error } = await supabase.from("meetings").insert({
    title,
    scheduled_at: isoScheduled,
    meet_url: meetUrl,
    notes_url: notesUrl,
    target_tags: targetTags,
    created_by: member.id,
  });

  if (error) return { error: error.message };

  // Notify only members matching the tagged departments/teams
  const recipients = await getMemberEmailsByTags(targetTags);
  if (recipients.length > 0) {
    const { subject, html } = meetingScheduledEmail({
      title,
      scheduledAt: isoScheduled,
      meetUrl,
      notesUrl,
      targetTags,
      createdByName: member.full_name,
    });
    await sendEmail({ to: recipients, subject, html });
  }

  revalidatePath("/dashboard/meetings");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteMeeting(id: string) {
  const { supabase, member } = await getCaller();
  if (
    !member ||
    !["owner", "co_founder", "lead"].includes(normalizeRole(member.role))
  ) {
    return { error: "Not authorized to delete meetings." };
  }

  const { error } = await supabase.from("meetings").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/dashboard/meetings");
  revalidatePath("/dashboard");
  return { success: true };
}