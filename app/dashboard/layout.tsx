import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  LayoutDashboard,
  CheckSquare,
  Calendar,
  FolderOpen,
  Users,
  Mail,
} from "lucide-react";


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
    .select("id, full_name, email, role, department, must_change_password")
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
            <span className="text-chalk">{user.email}</span> is not listed as an active member in DDev Hub. Ask an Owner or Co-founder to add you.
          </p>
        </div>
      </main>
    );
  }

  if (member.must_change_password) {
    redirect("/reset-password");
  }

  const canManageTeam = member.role === "owner" || member.role === "co_founder";
  const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&authuser=${encodeURIComponent(
    member.email
  )}`;

  const navItems = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/tasks", label: "Tasks", icon: CheckSquare },
    { href: "/dashboard/meetings", label: "Meetings", icon: Calendar },
    { href: "/dashboard/docs", label: "Docs & Drive", icon: FolderOpen },
    ...(canManageTeam
      ? [{ href: "/dashboard/members", label: "Team", icon: Users }]
      : []),
  ];

  return (
    <div className="min-h-screen flex bg-void text-chalk" data-surface="product">
      {/* Dark Navigation Rail */}
      <aside
        data-surface="rail"
        className="w-64 shrink-0 border-r border-line bg-ink flex flex-col justify-between p-4"
      >
        <div className="space-y-6">
          <div className="px-2">
            <p className="readout">Internal Portal</p>
            <h2 className="text-xl font-semibold tracking-tight text-chalk mt-0.5">
              DDev Hub
            </h2>
          </div>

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
        </div>

        <div className="panel p-3 space-y-1">
          <p className="text-sm font-medium text-chalk truncate">
            {member.full_name}
          </p>
          <p className="readout text-volt-ink">{member.role.replace("_", " ")}</p>
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-8 overflow-y-auto">{children}</main>
    </div>
  );
}