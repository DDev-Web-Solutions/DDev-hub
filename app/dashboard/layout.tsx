import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SignOutButton from "@/components/SignOutButton";
import TopNav from "@/components/TopNav";
import RealtimeListener from "@/components/RealtimeListener";
import DashboardShell from "@/components/DashboardShell";
import SidebarNav from "@/components/SidebarNav";
import SidebarUserCard from "@/components/SidebarUserCard";
import PasswordExpiryBanner from "@/components/PasswordExpiryBanner";

const PASSWORD_MAX_AGE_DAYS = 45;
const PASSWORD_WARNING_DAYS = 44;

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    redirect("/login");
  }

  const { data: member } = await supabase
    .from("team_members")
    .select(
      "id, full_name, email, role, team, department, must_change_password, password_changed_at, is_new_joiner, onboarding_completed, avatar_url"
    )
    .eq("email", user.email)
    .eq("is_active", true)
    .single();

  if (!member) {
    return (
      <main className="min-h-screen bg-ink flex items-center justify-center p-4">
        <div className="panel max-w-md p-8 space-y-4 text-center">
          <p className="readout text-alert">Access Denied</p>
          <h1 className="text-xl font-semibold text-chalk">
            Account not authorized
          </h1>
          <p className="text-sm text-mute">
            <span className="text-chalk">{user.email}</span> is not listed as an
            active member in DDev Hub. Ask an Owner or Co-founder to add you.
          </p>
          <SignOutButton />
        </div>
      </main>
    );
  }

  const lastChanged = member.password_changed_at
    ? new Date(member.password_changed_at).getTime()
    : 0;
  const daysSinceChange = (Date.now() - lastChanged) / (1000 * 60 * 60 * 24);

  if (member.must_change_password || daysSinceChange >= PASSWORD_MAX_AGE_DAYS) {
    redirect("/reset-password?reason=expired");
  }

  if (member.is_new_joiner && !member.onboarding_completed) {
    redirect("/onboarding");
  }

  const daysLeft = Math.max(
    1,
    Math.ceil(PASSWORD_MAX_AGE_DAYS - daysSinceChange)
  );
  const showPasswordWarning = daysLeft <= PASSWORD_WARNING_DAYS;

  const canManageTeam =
    member.department?.trim().toLowerCase() === "leadership";

  const sidebarContent = (
    <>
      <SidebarNav canManageTeam={canManageTeam} />

      <div className="space-y-2 pt-4">
        <SidebarUserCard
          fullName={member.full_name}
          team={member.team ?? null}
          avatarUrl={member.avatar_url ?? null}
        />
        <SignOutButton />
      </div>
    </>
  );

  return (
    <>
      <RealtimeListener />
      <DashboardShell
        topNav={<TopNav userName={member.full_name} />}
        sidebar={sidebarContent}
      >
        {showPasswordWarning && (
          <PasswordExpiryBanner
            daysLeft={daysLeft}
            maxAgeDays={PASSWORD_MAX_AGE_DAYS}
            changePasswordHref="/dashboard/profile"
          />
        )}
        {children}
      </DashboardShell>
    </>
  );
}