"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type SidebarUserCardProps = {
  fullName: string;
  team: string | null;
  avatarUrl: string | null;
};

export default function SidebarUserCard({
  fullName,
  team,
  avatarUrl,
}: SidebarUserCardProps) {
  const pathname = usePathname();
  const isActive =
    pathname === "/dashboard/profile" ||
    pathname.startsWith("/dashboard/profile/");

  return (
    <Link
      href="/dashboard/profile"
      aria-current={isActive ? "page" : undefined}
      className={`flex items-center gap-3 p-3 rounded-xl border transition cursor-pointer ${
        isActive
          ? "bg-raised border-volt"
          : "bg-raised/40 border-line hover:border-volt/60 hover:bg-raised"
      }`}
    >
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={fullName}
          className="w-10 h-10 rounded-full object-cover border border-line shrink-0"
        />
      ) : (
        <div className="w-10 h-10 rounded-full bg-volt-wash text-volt-ink flex items-center justify-center text-sm font-semibold shrink-0">
          {fullName.slice(0, 2).toUpperCase()}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-chalk truncate">{fullName}</p>
        <p className="readout text-[10px] text-volt-ink truncate mt-0.5">
          {team ? team.replaceAll("_", " ") : "Unassigned"}
        </p>
      </div>
    </Link>
  );
}