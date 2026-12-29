import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProfileClient from "./ProfileClient";

const PASSWORD_MAX_AGE_DAYS = 45;

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) redirect("/login");

  const { data: member } = await supabase
    .from("team_members")
    .select(
      "id, full_name, email, role, department, team, phone, personal_email, avatar_url, password_changed_at, availability_status, leave_return_date"
    )
    .eq("email", user.email)
    .eq("is_active", true)
    .single();

  if (!member) redirect("/login");

  const lastChanged = member.password_changed_at
    ? new Date(member.password_changed_at).getTime()
    : 0;
  const elapsedDays = (Date.now() - lastChanged) / (1000 * 60 * 60 * 24);
  const daysLeft = Math.max(0, Math.ceil(PASSWORD_MAX_AGE_DAYS - elapsedDays));

  return (
    <div className="w-full space-y-6">
      {/* <div>
        <p className="readout">Account</p>
        <h1 className="text-3xl font-semibold text-chalk mt-1">Profile</h1>
      </div> */}

      <ProfileClient member={member} daysLeft={daysLeft} />
    </div>
  );
}