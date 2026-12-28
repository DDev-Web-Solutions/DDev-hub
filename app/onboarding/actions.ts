"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAudit } from "@/lib/audit";

export async function toggleOnboardingItem(itemId: string, completed: boolean) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) return { error: "Not authenticated." };

  const admin = createAdminClient();
  const { data: member } = await admin
    .from("team_members")
    .select("id")
    .eq("email", user.email)
    .single();

  if (!member) return { error: "Member not found." };

  const { error } = await admin
    .from("onboarding_items")
    .update({
      is_completed: completed,
      completed_at: completed ? new Date().toISOString() : null,
    })
    .eq("id", itemId)
    .eq("member_id", member.id);

  if (error) return { error: error.message };

  // Check if all formalities are now completed
  const { data: remaining } = await admin
    .from("onboarding_items")
    .select("id")
    .eq("member_id", member.id)
    .eq("is_completed", false);

  if (remaining && remaining.length === 0) {
    await admin
      .from("team_members")
      .update({
        onboarding_completed: true,
        is_new_joiner: false,
      })
      .eq("id", member.id);

    await logAudit(member.id, "onboarding_completed", { email: user.email });
    return { success: true, allDone: true };
  }

  revalidatePath("/onboarding");
  return { success: true, allDone: false };
}