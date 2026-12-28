"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";

export async function completePasswordReset(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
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
    .select("is_new_joiner, onboarding_completed")
    .single();

  if (dbError) {
    return {
      error: `Password saved, but failed to update status: ${dbError.message}`,
    };
  }

  // 3. Route based on new-joiner status
  if (member?.is_new_joiner && !member?.onboarding_completed) {
    redirect("/onboarding");
  }

  redirect("/dashboard");
}