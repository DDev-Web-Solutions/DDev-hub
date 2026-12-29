"use client";

import { useState } from "react";

export type MemberAvailabilityRow = {
  id: string;
  full_name: string;
  team: string | null;
  availability_status: string | null;
  leave_return_date: string | null;
  open_tasks_count?: number;
};

type StatusFilter = "all" | "available" | "working" | "busy_pa" | "leave";

const STATUS_META: Record<
  Exclude<StatusFilter, "all">,
  { label: string; dotClass: string; badgeClass: string }
> = {
  available: {
    label: "Available",
    dotClass: "bg-volt",
    badgeClass: "bg-volt-wash text-volt-ink",
  },
  working: {
    label: "Working",
    dotClass: "bg-sky-400",
    badgeClass: "bg-sky-500/15 text-sky-300",
  },
  busy_pa: {
    label: "Busy (P/A)",
    dotClass: "bg-amber-400",
    badgeClass: "bg-amber-500/15 text-amber-300",
  },
  leave: {
    label: "Leave",
    dotClass: "bg-alert",
    badgeClass: "bg-alert/15 text-alert",
  },
};

function normalizeStatus(value: string | null): Exclude<StatusFilter, "all"> {
  if (value === "working" || value === "busy_pa" || value === "leave") {
    return value;
  }
  return "available";
}

export default function MemberAvailabilityTable({
  members,
}: {
  members: MemberAvailabilityRow[];
}) {
  const [filter, setFilter] = useState<StatusFilter>("all");

  const enriched = members.map((m) => ({
    ...m,
    statusKey: normalizeStatus(m.availability_status),
  }));

  const filtered =
    filter === "all"
      ? enriched
      : enriched.filter((m) => m.statusKey === filter);

  const counts = {
    all: enriched.length,
    available: enriched.filter((m) => m.statusKey === "available").length,
    working: enriched.filter((m) => m.statusKey === "working").length,
    busy_pa: enriched.filter((m) => m.statusKey === "busy_pa").length,
    leave: enriched.filter((m) => m.statusKey === "leave").length,
  };

  return (
    <div className="space-y-4">
      {/* Status filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: "all", label: "ALL" },
            { key: "available", label: "AVAILABLE" },
            { key: "working", label: "WORKING" },
            { key: "busy_pa", label: "BUSY (P/A)" },
            { key: "leave", label: "LEAVE" },
          ] as { key: StatusFilter; label: string }[]
        ).map((pill) => {
          const active = filter === pill.key;
          return (
            <button
              key={pill.key}
              type="button"
              onClick={() => setFilter(pill.key)}
              className={`readout px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                active
                  ? "bg-volt text-ink border-volt"
                  : "bg-raised border-line text-mute hover:text-chalk hover:border-line/80"
              }`}
            >
              {pill.label}{" "}
              <span className={active ? "opacity-80" : "text-mute/70"}>
                ({counts[pill.key]})
              </span>
            </button>
          );
        })}
      </div>

      {/* Availability Table */}
      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-[11px] uppercase tracking-wider text-mute">
                <th className="py-3.5 px-4 font-medium">Member</th>
                <th className="py-3.5 px-4 font-medium">Team</th>
                <th className="py-3.5 px-4 font-medium">Status</th>
                <th className="py-3.5 px-4 font-medium">Return Date</th>
                <th className="py-3.5 px-4 font-medium text-right">
                  Open Tasks
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-sm text-mute"
                  >
                    No members match this availability filter.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => {
                  const meta = STATUS_META[m.statusKey];
                  return (
                    <tr key={m.id} className="hover:bg-raised/40 transition">
                      <td className="py-3.5 px-4 font-medium text-chalk">
                        {m.full_name}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-mute">
                        {m.team ? m.team.replaceAll("_", " ") : "Unassigned"}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 readout px-2.5 py-1 rounded ${meta.badgeClass}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`}
                          />
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-mute">
                        {m.statusKey === "leave" && m.leave_return_date
                          ? m.leave_return_date
                          : "—"}
                      </td>
                      <td className="py-3.5 px-4 text-right tnum text-chalk">
                        {m.open_tasks_count ?? 0}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}