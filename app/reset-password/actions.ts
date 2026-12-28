"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAudit } from "@/lib/audit";

export async function completePasswordReset() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return { error: "Not authenticated." };
  }

  const admin = createAdminClient();
  const { data: member, error } = await admin
    .from("team_members")
    .update({
      must_change_password: false,
      password_changed_at: new Date().toISOString(),
    })
    .eq("email", user.email)
    .select("id")
    .single();

  if (error) {
    return { error: error.message };
  }

  await logAudit(member?.id ?? null, "password_reset", { email: user.email });
  return { success: true };
}