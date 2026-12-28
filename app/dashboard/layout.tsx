import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SignOutButton from "@/components/SignOutButton";
import TopNav from "@/components/TopNav";
import RealtimeListener from "@/components/RealtimeListener";
import {
  LayoutDashboard,
  Megaphone,
  CheckSquare,
  MessageSquareText,
  Lightbulb,
  BookOpenCheck,
  FolderOpen,
  Users,
  UserCircle,
  Mail,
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
      "id, full_name, email, role, department, must_change_password, password_changed_at, is_new_joiner, onboarding_completed, avatar_url"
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

  const canManageTeam = member.role === "owner" || member.role === "co_founder";
  const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&authuser=${encodeURIComponent(
    member.email
  )}`;

  const navItems = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/announcements", label: "Announcements", icon: Megaphone },
    { href: "/dashboard/tasks", label: "Tasks", icon: CheckSquare },
    { href: "/dashboard/standups", label: "Standups", icon: MessageSquareText },
    { href: "/dashboard/innovation", label: "Innovation Lane", icon: Lightbulb },
    { href: "/dashboard/decisions", label: "Decisions", icon: BookOpenCheck },
    { href: "/dashboard/docs", label: "Docs & Drive", icon: FolderOpen },
    ...(canManageTeam
      ? [{ href: "/dashboard/members", label: "Team & Audit", icon: Users }]
      : []),
    { href: "/dashboard/profile", label: "Profile", icon: UserCircle },
  ];

  return (
    <div
      className="h-screen flex flex-col overflow-hidden bg-void text-chalk"
      data-surface="product"
    >
      <RealtimeListener />

      {/* Fixed Top Navigation */}
      <TopNav userName={member.full_name} />

      {/* Body: Fixed Sidebar + Scrollable Main Panel */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <aside
          data-surface="rail"
          className="w-64 shrink-0 border-r border-line bg-ink flex flex-col justify-between p-4 overflow-y-auto"
        >
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-mute hover:text-chalk hover:bg-panel transition"
                >
                  <Icon className="w-4 h-4 text-volt-ink" />
                  {item.label}
                </Link>
              );
            })}

            <a
              href={gmailComposeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-mute hover:text-chalk hover:bg-panel transition"
            >
              <Mail className="w-4 h-4 text-volt-ink" />
              Compose Mail
            </a>
          </nav>

          <div className="space-y-2 pt-4">
            <div className="panel p-3 flex items-center gap-3">
              {member.avatar_url ? (
                <img
                  src={member.avatar_url}
                  alt={member.full_name}
                  className="w-9 h-9 rounded-full object-cover border border-line shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-volt-wash text-volt-ink flex items-center justify-center text-xs font-semibold shrink-0">
                  {member.full_name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-medium text-chalk truncate">
                  {member.full_name}
                </p>
                <p className="readout text-volt-ink">
                  {member.role.replace("_", " ")}
                </p>
              </div>
            </div>
            <SignOutButton />
          </div>
        </aside>

        {/* Only this right panel scrolls */}
        <main className="flex-1 min-h-0 overflow-y-auto p-6 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}