"use client";

import { usePathname } from "next/navigation";

const PAGE_META: Record<string, { eyebrow: string; title: string }> = {
  "/dashboard": { eyebrow: "Workspace", title: "Overview" },
  "/dashboard/announcements": { eyebrow: "Broadcast", title: "Announcements" },
  "/dashboard/tasks": { eyebrow: "Workspace", title: "Tasks" },
  "/dashboard/standups": { eyebrow: "Workspace", title: "Daily Standups" },
  "/dashboard/innovation": { eyebrow: "R&D Hub", title: "Innovation Lane" },
  "/dashboard/decisions": { eyebrow: "Knowledge", title: "Decisions & Changelog" },
  "/dashboard/docs": { eyebrow: "Workspace", title: "Docs & Drive" },
  "/dashboard/meetings": { eyebrow: "Workspace", title: "Meetings" },
  "/dashboard/members": { eyebrow: "Administration", title: "Team & Audit" },
  "/dashboard/profile": { eyebrow: "Account", title: "Profile" },
};

export default function TopNav({ userName }: { userName: string }) {
  const pathname = usePathname();

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const meta = PAGE_META[pathname] ?? { eyebrow: "Workspace", title: "DDev Hub" };

  return (
    <header className="h-16 shrink-0 border-b border-line bg-ink flex items-center">
      {/* Left section: matches sidebar width (w-64) */}
      <div className="w-64 shrink-0 h-full border-r border-line px-6 flex items-center gap-3">
        <img
          src="/logo.png"
          alt="DDev Hub"
          className="h-8 w-8 rounded-md object-cover border border-line shrink-0"
        />
        <div className="min-w-0">
          <p className="readout leading-none">Internal Portal</p>
          <span className="text-sm font-semibold tracking-tight text-chalk truncate block">
            DDev Hub
          </span>
        </div>
      </div>

      {/* Right section: Page header on left, Name + Date on right */}
      <div className="flex-1 h-full px-6 md:px-8 flex items-center justify-between gap-4">
        <div>
          <p className="readout text-[10px] leading-none">{meta.eyebrow}</p>
          <p className="text-sm font-semibold text-chalk leading-tight mt-0.5">
            {meta.title}
          </p>
        </div>

        <div className="text-right">
          <p className="text-sm font-medium text-volt-ink leading-tight">
            {userName}
          </p>
          <p className="readout text-[10px] leading-none mt-1.5">{today}</p>
        </div>
      </div>
    </header>
  );
}