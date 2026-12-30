import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SignOutButton from "@/components/SignOutButton";
import TopNav from "@/components/TopNav";
import RealtimeListener from "@/components/RealtimeListener";
import DashboardShell from "@/components/DashboardShell";
import {
  LayoutDashboard,
  Megaphone,
  CheckSquare,
  MessageSquareText,
  Lightbulb,
  BookOpenCheck,
  FolderOpen,
  Users,
  Map as MapIcon,
  Calendar,
  Link2,
} from "lucide-react";

const PASSWORD_MAX_AGE_DAYS = 45;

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

  // Team & Audit is visible only to the Leadership department
  const canManageTeam =
    member.department?.trim().toLowerCase() === "leadership";

  const navItems = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/announcements", label: "Announcements", icon: Megaphone },
    { href: "/dashboard/roadmap", label: "Roadmap", icon: MapIcon },
    { href: "/dashboard/tasks", label: "Tasks", icon: CheckSquare },
    { href: "/dashboard/standups", label: "Standups", icon: MessageSquareText },
    { href: "/dashboard/meetings", label: "Meetings", icon: Calendar },
    { href: "/dashboard/innovation", label: "Innovation Lane", icon: Lightbulb },
    { href: "/dashboard/decisions", label: "Decisions", icon: BookOpenCheck },
    { href: "/dashboard/docs", label: "Docs & Drive", icon: FolderOpen },
    ...(canManageTeam
      ? [{ href: "/dashboard/members", label: "Team & Audit", icon: Users }]
      : []),
    // { href: "/dashboard/profile", label: "Profile", icon: UserCircle },
    { href: "/dashboard/links", label: "Links & Support", icon: Link2 },
  ];

  const sidebarContent = (
    <>
      <nav className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-mute hover:text-chalk hover:bg-panel transition"
            >
              <Icon className="w-4 h-4 text-volt-ink shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 pt-4">
        <Link
          href="/dashboard/profile"
          className="flex items-center gap-3 p-3 rounded-xl border border-line bg-raised/40 hover:border-volt/60 hover:bg-raised transition cursor-pointer"
        >
          {member.avatar_url ? (
            <img
              src={member.avatar_url}
              alt={member.full_name}
              className="w-10 h-10 rounded-full object-cover border border-line shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-volt-wash text-volt-ink flex items-center justify-center text-sm font-semibold shrink-0">
              {member.full_name.slice(0, 2).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-chalk truncate">
              {member.full_name}
            </p>
            <p className="readout text-[10px] text-volt-ink truncate mt-0.5">
              {member.team ? member.team.replaceAll("_", " ") : "Unassigned"}
            </p>
          </div>
        </Link>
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
        {children}
      </DashboardShell>
    </>
  );
}