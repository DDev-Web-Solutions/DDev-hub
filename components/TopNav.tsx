"use client";

import { usePathname } from "next/navigation";
import { PAGE_META } from "@/lib/pageMeta";

export default function TopNav({ userName }: { userName: string }) {
  const pathname = usePathname();

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

  const meta = PAGE_META[pathname] ?? {
    eyebrow: "Workspace",
    title: "DDev Hub",
  };

  return (
    <header className="h-16 shrink-0 bg-ink flex items-center lg:border-b lg:border-line">
      {/* Left section: matches sidebar width on desktop only */}
      <div className="shrink-0 h-full px-2 sm:px-4 lg:w-64 lg:px-6 lg:border-r lg:border-line flex items-center gap-2.5 sm:gap-3">
        <img
          src="/logo.png"
          alt="DDev Hub"
          className="h-8 w-8 rounded-md object-cover border border-line shrink-0"
        />
        <div className="min-w-0">
          <p className="readout leading-none hidden sm:block">Internal Portal</p>
          <span className="text-sm font-semibold tracking-tight text-chalk truncate block">
            DDev Hub
          </span>
        </div>
      </div>

      {/* Right section: Page header (desktop only) + Name & Date (all screens) */}
      <div className="flex-1 min-w-0 h-full px-3 sm:px-6 lg:px-8 flex items-center justify-end lg:justify-between gap-3">
        {/* Shown in top bar on desktop; shown above content on mobile */}
        <div className="hidden lg:block min-w-0">
          <p className="readout text-[10px] leading-none">{meta.eyebrow}</p>
          <p className="text-sm font-semibold text-chalk leading-tight mt-0.5 truncate">
            {meta.title}
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className="text-xs sm:text-sm font-medium text-volt-ink leading-tight">
            {userName}
          </p>
          <p className="readout text-[10px] leading-none mt-1">{today}</p>
        </div>
      </div>
    </header>
  );
}