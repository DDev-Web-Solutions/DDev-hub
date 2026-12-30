"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAudit } from "@/lib/audit";
import { sendEmail, welcomeMemberEmail } from "@/lib/email";

const DEFAULT_ONBOARDING_ITEMS = [
  {
    title: "Sign NDA & Team Agreement",
    description: "Complete and return your signed onboarding agreement.",
    sort_order: 1,
  },
  {
    title: "Accept GitHub Organization Invite",
    description: "Join DDev-Web-Solutions on GitHub.",
    sort_order: 2,
  },
  {
    title: "Review Product PRD & Roadmap",
    description: "Read the current APTA documentation before your first task.",
    sort_order: 3,
  },
  {
    title: "Set Up Local Dev Environment",
    description: "Clone the repo and verify your local build runs cleanly.",
    sort_order: 4,
  },
];

async function verifyAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return { caller: null };

  const { data: caller } = await supabase
    .from("team_members")
    .select("id, role, department, email")
    .eq("email", user.email)
    .eq("is_active", true)
    .single();

  if (
    !caller ||
    caller.department?.trim().toLowerCase() !== "leadership"
  ) {
    return { caller: null };
  }
  return { caller };
}

export async function createTeamMember(formData: FormData) {
  const { caller } = await verifyAdmin();
  if (!caller) {
    return { error: "Only the Leadership department can create accounts." };
  }

  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const tempPassword = String(formData.get("temp_password") ?? "");
  const role = String(formData.get("role") ?? "member");
  const department = String(formData.get("department") ?? "Engineering").trim();
  const team = String(formData.get("team") ?? "").trim();
  const isNewJoiner = formData.get("is_new_joiner") === "on";

  if (!fullName || !email || !tempPassword) {
    return { error: "All fields are required." };
  }
  if (!email.endsWith(".ddev@gmail.com")) {
    return { error: "Only .ddev@gmail.com email addresses are allowed." };
  }
  if (tempPassword.length < 8) {
    return { error: "Temporary password must be at least 8 characters." };
  }

  const admin = createAdminClient();
  const { error: authError } = await admin.auth.admin.createUser({
    email,
    password: tempPassword,
    email_confirm: true,
  });
  if (authError) return { error: authError.message };

  const { data: newMember, error: dbError } = await admin
    .from("team_members")
    .insert({
      email,
      full_name: fullName,
      role,
      department,
      team: team || null,
      is_active: true,
      must_change_password: true,
      password_changed_at: new Date().toISOString(),
      is_new_joiner: isNewJoiner,
      onboarding_completed: !isNewJoiner,
    })
    .select("id")
    .single();

  if (dbError) return { error: dbError.message };

  if (isNewJoiner && newMember?.id) {
    await admin.from("onboarding_items").insert(
      DEFAULT_ONBOARDING_ITEMS.map((item) => ({
        member_id: newMember.id,
        ...item,
      }))
    );
  }

  // Send welcome email with login credentials & onboarding notice
  const { subject, html } = welcomeMemberEmail({
    fullName,
    email,
    tempPassword,
    isNewJoiner,
  });
  await sendEmail({ to: email, subject, html });

  await logAudit(caller.id, "member_created", {
    email,
    role,
    department,
    team: team || null,
    is_new_joiner: isNewJoiner,
  });

  revalidatePath("/dashboard/members");
  return { success: true };
}

export async function updateMemberRole(memberId: string, newRole: string) {
  const { caller } = await verifyAdmin();
  if (!caller) return { error: "Not authorized." };

  const admin = createAdminClient();
  const { error } = await admin
    .from("team_members")
    .update({ role: newRole })
    .eq("id", memberId);

  if (error) return { error: error.message };

  await logAudit(caller.id, "role_changed", {
    member_id: memberId,
    new_role: newRole,
  });
  revalidatePath("/dashboard/members");
  return { success: true };
}

export async function toggleMemberActive(
  memberId: string,
  email: string,
  active: boolean
) {
  const { caller } = await verifyAdmin();
  if (!caller) return { error: "Not authorized." };
  if (caller.id === memberId) {
    return { error: "You cannot deactivate yourself." };
  }

  const admin = createAdminClient();

  const { error } = await admin
    .from("team_members")
    .update({ is_active: active })
    .eq("id", memberId);

  if (error) return { error: error.message };

  // Kill Switch: immediately ban/unban in Supabase Auth
  const { data: usersList } = await admin.auth.admin.listUsers();
  const targetUser = usersList?.users?.find((u) => u.email === email);
  if (targetUser) {
    await admin.auth.admin.updateUserById(targetUser.id, {
      ban_duration: active ? "none" : "876000h",
    });
  }

  await logAudit(
    caller.id,
    active ? "member_reactivated" : "member_deactivated",
    { email, member_id: memberId }
  );

  revalidatePath("/dashboard/members");
  return { success: true };
}