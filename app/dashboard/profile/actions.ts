"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAudit } from "@/lib/audit";
import { passwordChangedEmail, sendEmail } from "@/lib/email";

export async function updateProfile(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) return { error: "Not authenticated." };

  const phone = String(formData.get("phone") ?? "").trim() || null;
  const personalEmail = String(formData.get("personal_email") ?? "").trim() || null;
  const availabilityStatus = String(formData.get("availability_status") ?? "available");
  const leaveReturnDate =
    availabilityStatus === "on_leave"
      ? String(formData.get("leave_return_date") ?? "") || null
      : null;

  const admin = createAdminClient();
  const { error } = await admin
    .from("team_members")
    .update({
      phone,
      personal_email: personalEmail,
      availability_status: availabilityStatus,
      leave_return_date: leaveReturnDate,
    })
    .eq("email", user.email);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard/members");
  revalidatePath("/dashboard", "layout");
  return { success: true };
}

export async function saveAvatarUrl(avatarUrl: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) return { error: "Not authenticated." };

  const admin = createAdminClient();
  const { error } = await admin
    .from("team_members")
    .update({ avatar_url: avatarUrl })
    .eq("email", user.email);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard", "layout");
  return { success: true };
}

export async function markPasswordChanged() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) return { error: "Not authenticated." };

  const admin = createAdminClient();
  const { data: member, error } = await admin
    .from("team_members")
    .update({
      must_change_password: false,
      password_changed_at: new Date().toISOString(),
    })
    .eq("email", user.email)
    .select("id, full_name")
    .single();

  if (error) return { error: error.message };

  await logAudit(member?.id ?? null, "password_reset", {
    email: user.email,
    source: "profile",
  });

  // Send password changed security alert
  const { subject, html } = passwordChangedEmail({
    fullName: member?.full_name || "Team Member",
  });
  await sendEmail({ to: user.email, subject, html });

  revalidatePath("/dashboard/profile");
  return { success: true };
}