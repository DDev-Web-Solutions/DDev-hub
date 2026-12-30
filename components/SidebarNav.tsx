"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/announcements", label: "Announcements", icon: Megaphone },
  { href: "/dashboard/roadmap", label: "Roadmap", icon: MapIcon },
  { href: "/dashboard/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/dashboard/standups", label: "Standups", icon: MessageSquareText },
  { href: "/dashboard/meetings", label: "Meetings", icon: Calendar },
  { href: "/dashboard/innovation", label: "Innovation Lane", icon: Lightbulb },
  { href: "/dashboard/decisions", label: "Decisions", icon: BookOpenCheck },
  { href: "/dashboard/docs", label: "Docs & Drive", icon: FolderOpen },
  { href: "/dashboard/members", label: "Team & Audit", icon: Users, leadershipOnly: true },
  { href: "/dashboard/links", label: "Links & Support", icon: Link2 },
];

export default function SidebarNav({
  canManageTeam,
}: {
  canManageTeam: boolean;
}) {
  const pathname = usePathname();

  const items = NAV_ITEMS.filter(
    (item) => !item.leadershipOnly || canManageTeam
  );

  return (
    <nav className="space-y-1">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${
              isActive
                ? "bg-volt-wash text-chalk font-medium border border-volt/40"
                : "text-mute hover:text-chalk hover:bg-panel border border-transparent"
            }`}
          >
            <Icon
              className={`w-4 h-4 shrink-0 ${
                isActive ? "text-volt" : "text-volt-ink"
              }`}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}