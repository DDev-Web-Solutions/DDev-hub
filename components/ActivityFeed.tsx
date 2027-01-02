"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Activity,
  Megaphone,
  MessageSquare,
  CalendarCheck,
  CheckCheck,
  ArrowUpRight,
} from "lucide-react";

export type ActivityItem = {
  id: string;
  source: "task_note" | "announcement" | "standup";
  title: string;
  body: string;
  actor: string;
  badge: string;
  href: string;
  createdAt: string;
};

const STORAGE_KEY = "ddev_hub_activity_last_seen_at";

function formatRelativeTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    timeZone: "Asia/Kolkata",
  });
}

function getSourceMeta(source: ActivityItem["source"]) {
  if (source === "announcement") {
    return {
      icon: Megaphone,
      iconClass: "text-amber-300 bg-amber-400/10 border-amber-400/30",
      badgeClass: "text-amber-300 bg-amber-400/10 border-amber-400/30",
    };
  }
  if (source === "standup") {
    return {
      icon: CalendarCheck,
      iconClass: "text-volt-ink bg-volt-wash border-volt/30",
      badgeClass: "text-volt-ink bg-volt-wash border-volt/30",
    };
  }
  return {
    icon: MessageSquare,
    iconClass: "text-chalk bg-raised border-line",
    badgeClass: "text-mute bg-raised border-line",
  };
}

export default function ActivityFeed({ items }: { items: ActivityItem[] }) {
  const [lastSeenAt, setLastSeenAt] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [filter, setFilter] = useState<
    "all" | "task_note" | "announcement" | "standup"
  >("all");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) setLastSeenAt(saved);
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  const unreadIds = useMemo(() => {
    if (!hydrated || !items.length) return new Set<string>();
    const seenMs = lastSeenAt ? new Date(lastSeenAt).getTime() : 0;
    return new Set(
      items
        .filter((item) => new Date(item.createdAt).getTime() > seenMs)
        .map((item) => item.id)
    );
  }, [items, lastSeenAt, hydrated]);

  const unreadCount = unreadIds.size;

  const visible = useMemo(() => {
    if (filter === "all") return items;
    return items.filter((item) => item.source === filter);
  }, [items, filter]);

  const handleMarkAllRead = () => {
    const nowIso = new Date().toISOString();
    setLastSeenAt(nowIso);
    try {
      window.localStorage.setItem(STORAGE_KEY, nowIso);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="panel p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="p-2 rounded-lg bg-raised border border-line text-volt">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-medium text-chalk">
                Recent Activity
              </h2>
              {unreadCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-volt text-ink text-[10px] font-mono font-semibold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-ink animate-pulse" />
                  {unreadCount} new
                </span>
              )}
            </div>
            <p className="text-xs text-mute">
              Latest updates across tasks, GitHub events, announcements, and
              standups
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "all", label: "All" },
              { key: "task_note", label: "Tasks" },
              { key: "announcement", label: "Updates" },
              { key: "standup", label: "Standups" },
            ] as const
          ).map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => setFilter(chip.key)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono uppercase tracking-wider transition cursor-pointer ${
                filter === chip.key
                  ? "bg-volt text-ink font-medium"
                  : "bg-raised border border-line text-mute hover:text-chalk"
              }`}
            >
              {chip.label}
            </button>
          ))}

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-line bg-raised text-[11px] text-chalk hover:border-volt transition cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5 text-volt-ink" />
              Mark read
            </button>
          )}
        </div>
      </div>

      {!visible.length ? (
        <p className="text-sm text-mute py-4">
          No recent activity in this category yet.
        </p>
      ) : (
        <div className="divide-y divide-line">
          {visible.map((item) => {
            const meta = getSourceMeta(item.source);
            const Icon = meta.icon;
            const isUnread = unreadIds.has(item.id);

            return (
              <Link
                key={item.id}
                href={item.href}
                className={`group flex items-start justify-between gap-3 py-3 px-2 -mx-2 rounded-lg hover:bg-raised/40 transition ${
                  isUnread ? "border-l-2 border-l-volt pl-3 bg-volt-wash/5" : ""
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`p-2 rounded-lg border shrink-0 mt-0.5 ${meta.iconClass}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded border ${meta.badgeClass}`}
                      >
                        {item.badge}
                      </span>
                      <p className="text-sm font-medium text-chalk truncate">
                        {item.title}
                      </p>
                      {isUnread && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-volt shrink-0"
                          title="Unread"
                        />
                      )}
                    </div>
                    <p className="text-xs text-mute line-clamp-2 break-words">
                      {item.body}
                    </p>
                    <p className="text-[11px] text-mute/80 font-mono">
                      {item.actor} • {formatRelativeTime(item.createdAt)}
                    </p>
                  </div>
                </div>

                <ArrowUpRight className="w-4 h-4 text-mute group-hover:text-volt shrink-0 mt-1 transition" />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}