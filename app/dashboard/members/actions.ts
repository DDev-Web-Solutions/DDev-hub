"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function createTeamMember(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return { error: "Not authenticated." };
  }

  // 1. Verify caller is Owner or Co-founder
  const { data: caller } = await supabase
    .from("team_members")
    .select("role")
    .eq("email", user.email)
    .eq("is_active", true)
    .single();

  if (!caller || !["owner", "co_founder"].includes(caller.role)) {
    return { error: "Only owners and co-founders can create accounts." };
  }

  // 2. Read & validate inputs
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const tempPassword = String(formData.get("temp_password") ?? "");
  const role = String(formData.get("role") ?? "member");
  const department = String(formData.get("department") ?? "General").trim();

  if (!fullName || !email || !tempPassword) {
    return { error: "All fields are required." };
  }

  if (!email.endsWith(".ddev@gmail.com")) {
    return { error: "Only .ddev@gmail.com email addresses are allowed." };
  }

  if (tempPassword.length < 8) {
    return { error: "Temporary password must be at least 8 characters." };
  }

  // 3. Create Supabase Auth user with Admin API
  const admin = createAdminClient();
  const { error: authError } = await admin.auth.admin.createUser({
    email,
    password: tempPassword,
    email_confirm: true,
  });

  if (authError) {
    return { error: authError.message };
  }

  // 4. Insert into team_members with must_change_password = true
  const { error: dbError } = await admin.from("team_members").insert({
    email,
    full_name: fullName,
    role,
    department,
    is_active: true,
    must_change_password: true,
  });

  if (dbError) {
    return { error: dbError.message };
  }

  revalidatePath("/dashboard/members");
  return { success: true };
}