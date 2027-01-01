"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { PAGE_META } from "@/lib/pageMeta";

export default function DashboardShell({
  topNav,
  sidebar,
  children,
}: {
  topNav: React.ReactNode;
  sidebar: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const meta = PAGE_META[pathname] ?? {
    eyebrow: "Workspace",
    title: "DDev Hub",
  };

  // Auto-close mobile drawer on route change
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Lock background scroll while drawer is open
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div
      className="h-screen flex flex-col overflow-hidden bg-grid text-chalk"
      data-surface="product"
    >
      {/* Fixed Top Bar: Menu button (mobile only) + TopNav */}
      <div className="flex items-center shrink-0 border-b border-line bg-ink lg:border-b-0 lg:block">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="lg:hidden ml-3 p-2 rounded-lg text-chalk hover:bg-panel transition cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">{topNav}</div>
      </div>

      {/* Body: Drawer Sidebar (mobile) / Fixed Rail (desktop) + Scrollable Main */}
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        {/* Dark Backdrop (mobile only) */}
        {open && (
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          />
        )}

        <aside
          data-surface="rail"
          className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 border-r border-line bg-ink flex flex-col justify-between p-4 overflow-y-auto transform transition-transform duration-200 ease-out lg:static lg:translate-x-0 lg:z-auto ${
            open ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {/* Close button row (mobile only) */}
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-line lg:hidden">
            <span className="readout text-volt-ink">DDev Hub</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="p-1.5 rounded-lg text-mute hover:text-chalk hover:bg-panel transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 flex flex-col justify-between min-h-0">
            {sidebar}
          </div>
        </aside>

        {/* Scrollable right panel */}
        <main className="flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden p-4 sm:p-6 md:p-8">
          {/* Mobile / Tablet Page Title (above cards on all pages) */}
          <div className="lg:hidden mb-4">
            <p className="readout text-[10px] leading-none">{meta.eyebrow}</p>
            <h1 className="text-lg font-semibold text-chalk leading-tight mt-1">
              {meta.title}
            </h1>
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}