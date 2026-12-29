"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import { validatePasswordPolicy } from "@/lib/passwordPolicy";
import { passwordChangedEmail, sendEmail } from "@/lib/email";

export async function completePasswordReset(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const policyError = validatePasswordPolicy(password);
  if (policyError) {
    return { error: policyError };
  }

  if (password !== confirm) {
    return { error: "Passwords do not match." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return { error: "Session expired. Please log in again." };
  }

  // 1. Update password in Supabase Auth
  const { error: authError } = await supabase.auth.updateUser({ password });
  if (authError) {
    return { error: authError.message };
  }

  // 2. Clear reset flag & reset 45-day timer using Admin client (bypasses RLS)
  const admin = createAdminClient();
  const { data: member, error: dbError } = await admin
    .from("team_members")
    .update({
      must_change_password: false,
      password_changed_at: new Date().toISOString(),
    })
    .eq("email", user.email)
    .select("full_name, is_new_joiner, onboarding_completed")
    .single();

  if (dbError) {
    return {
      error: `Password saved, but failed to update status: ${dbError.message}`,
    };
  }

  // 3. Send password changed security alert
  const { subject, html } = passwordChangedEmail({
    fullName: member?.full_name || "Team Member",
  });
  await sendEmail({ to: user.email, subject, html });

  // 4. Route based on new-joiner status
  if (member?.is_new_joiner && !member?.onboarding_completed) {
    redirect("/onboarding");
  }

  redirect("/dashboard");
}