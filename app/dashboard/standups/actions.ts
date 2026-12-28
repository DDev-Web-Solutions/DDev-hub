"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function submitStandup(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return { error: "Not authenticated." };

  const { data: member } = await supabase
    .from("team_members")
    .select("id")
    .eq("email", user.email)
    .eq("is_active", true)
    .single();

  if (!member) return { error: "Member not found." };

  const yesterday = String(formData.get("yesterday") ?? "").trim();
  const today = String(formData.get("today") ?? "").trim();
  const blockers = String(formData.get("blockers") ?? "").trim() || null;

  if (!yesterday || !today) {
    return { error: "Yesterday and Today fields are required." };
  }

  const todayDate = new Date().toISOString().split("T")[0];

  const { error } = await supabase.from("daily_standups").upsert(
    {
      member_id: member.id,
      standup_date: todayDate,
      yesterday,
      today,
      blockers,
    },
    { onConflict: "member_id,standup_date" }
  );

  if (error) return { error: error.message };

  revalidatePath("/dashboard/standups");
  return { success: true };
}