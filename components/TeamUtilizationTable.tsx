"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownAZ,
  ArrowUpZA,
  ChevronLeft,
  ChevronRight,
  Info,
  Search,
  X,
} from "lucide-react";

const PAGE_SIZE = 5;

export type MemberStatRow = {
  member: {
    id: string;
    full_name: string;
    team: string | null;
  };
  open: number;
  due7: number;
  overdue: number;
  reviewRedo: number;
  done: number;
  onTime: number | null;
  standups: number;
};

function ColumnHeaderInfo({
  label,
  description,
  align = "left",
}: {
  label: string;
  description: string;
  align?: "left" | "right";
}) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      <span>{label}</span>
      <span className="relative group inline-flex items-center">
        <button
          type="button"
          aria-label={`About ${label}`}
          className="text-mute hover:text-volt focus:text-volt focus:outline-none transition"
        >
          <Info className="w-3 h-3" />
        </button>
        <span
          role="tooltip"
          className={`pointer-events-none opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-150 absolute top-full mt-2 w-56 z-30 rounded-lg border border-line bg-ink/95 backdrop-blur p-2.5 shadow-xl text-[11px] font-normal normal-case tracking-normal text-chalk leading-relaxed text-left whitespace-normal ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {description}
        </span>
      </span>
    </span>
  );
}

export default function TeamUtilizationTable({
  memberStats,
  standupStartDate,
}: {
  memberStats: MemberStatRow[];
  standupStartDate: string;
}) {
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);

  const filteredAndSorted = useMemo(() => {
    const query = search.trim().toLowerCase();

    const filtered = query
      ? memberStats.filter((row) => {
          const name = row.member.full_name.toLowerCase();
          const team = (row.member.team ?? "").replaceAll("_", " ").toLowerCase();
          return name.includes(query) || team.includes(query);
        })
      : memberStats;

    return [...filtered].sort((a, b) => {
      const cmp = a.member.full_name.localeCompare(b.member.full_name, undefined, {
        sensitivity: "base",
      });
      return sortOrder === "asc" ? cmp : -cmp;
    });
  }, [memberStats, search, sortOrder]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSorted.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedRows = filteredAndSorted.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const toggleSort = () => {
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    setPage(1);
  };

  return (
    <div className="panel p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-medium text-chalk">
            Team Utilization & Performance
          </h2>
          <p className="text-[11px] text-mute">
            Standups counted since {standupStartDate} (max 1 per day per member)
          </p>
        </div>
        <Link
          href="/dashboard/members"
          className="text-xs text-volt-ink hover:underline self-start sm:self-auto"
        >
          Manage team →
        </Link>
      </div>

      {/* Search & Alphabetical Sort Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-mute absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search by name or team (e.g. Backend)..."
            aria-label="Search members by name or team"
            className="w-full pl-9 pr-8 py-2 rounded-lg bg-raised border border-line text-xs text-chalk placeholder:text-mute focus:outline-none focus:border-volt transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => handleSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-mute hover:text-chalk transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={toggleSort}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-raised border border-line text-xs font-medium text-chalk hover:border-volt transition cursor-pointer shrink-0"
          title="Toggle alphabetical sorting"
        >
          {sortOrder === "asc" ? (
            <>
              <ArrowDownAZ className="w-3.5 h-3.5 text-volt-ink" />
              Name: A–Z
            </>
          ) : (
            <>
              <ArrowUpZA className="w-3.5 h-3.5 text-volt-ink" />
              Name: Z–A
            </>
          )}
        </button>
      </div>

      <div className="overflow-x-auto pb-2">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-line text-[11px] uppercase tracking-wider text-mute">
              <th className="pb-3 pr-4 font-medium">
                <button
                  type="button"
                  onClick={toggleSort}
                  className="inline-flex items-center gap-1 hover:text-chalk transition cursor-pointer uppercase"
                >
                  Member
                  {sortOrder === "asc" ? (
                    <ArrowDownAZ className="w-3 h-3 text-volt-ink" />
                  ) : (
                    <ArrowUpZA className="w-3 h-3 text-volt-ink" />
                  )}
                </button>
              </th>
              <th className="pb-3 px-3 font-medium">
                <ColumnHeaderInfo
                  label="Open"
                  description="Active tasks assigned to this member that are not yet marked Done."
                />
              </th>
              <th className="pb-3 px-3 font-medium">
                <ColumnHeaderInfo
                  label="Due 7d"
                  description="Open tasks assigned to this member with a due date within the next 7 days."
                />
              </th>
              <th className="pb-3 px-3 font-medium">
                <ColumnHeaderInfo
                  label="Review / Redo"
                  description="Tasks currently in Review (awaiting sign-off) or Redo (sent back for changes)."
                />
              </th>
              <th className="pb-3 px-3 font-medium">
                <ColumnHeaderInfo
                  label="Overdue"
                  description="Open tasks whose due date has passed without being marked Done."
                  align="right"
                />
              </th>
              <th className="pb-3 px-3 font-medium">
                <ColumnHeaderInfo
                  label="Done"
                  description="Total tasks assigned to this member that have been marked Done."
                  align="right"
                />
              </th>
              <th className="pb-3 px-3 font-medium">
                <ColumnHeaderInfo
                  label="Standups"
                  description={`Unique days this member submitted a standup since ${standupStartDate} (max 1 per day).`}
                  align="right"
                />
              </th>
              <th className="pb-3 pl-3 font-medium text-right">
                <ColumnHeaderInfo
                  label="On-Time"
                  description="Percentage of completed tasks (with due dates) finished on or before their due date."
                  align="right"
                />
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-sm">
            {!paginatedRows.length ? (
              <tr>
                <td
                  colSpan={8}
                  className="py-8 text-center text-xs text-mute"
                >
                  No members found matching &ldquo;{search}&rdquo;.
                </td>
              </tr>
            ) : (
              paginatedRows.map((row) => (
                <tr key={row.member.id} className="hover:bg-raised/40">
                  <td className="py-3 pr-4">
                    <p className="font-medium text-chalk">
                      {row.member.full_name}
                    </p>
                    <p className="text-[11px] text-mute">
                      {row.member.team
                        ? row.member.team.replaceAll("_", " ")
                        : "Unassigned"}
                    </p>
                  </td>
                  <td className="py-3 px-3 tnum text-chalk">{row.open}</td>
                  <td className="py-3 px-3 tnum text-chalk">{row.due7}</td>
                  <td className="py-3 px-3 tnum text-chalk">
                    {row.reviewRedo}
                  </td>
                  <td className="py-3 px-3 tnum">
                    {row.overdue > 0 ? (
                      <span className="inline-flex items-center gap-1 text-alert font-medium">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {row.overdue}
                      </span>
                    ) : (
                      <span className="text-mute">0</span>
                    )}
                  </td>
                  <td className="py-3 px-3 tnum text-volt-ink">{row.done}</td>
                  <td className="py-3 px-3 tnum text-chalk">{row.standups}</td>
                  <td className="py-3 pl-3 tnum text-right text-chalk">
                    {row.onTime === null ? "—" : `${row.onTime}%`}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="pt-2 border-t border-line flex items-center justify-between gap-3">
          <p className="text-xs text-mute font-mono">
            Showing {startIndex + 1}–
            {Math.min(startIndex + PAGE_SIZE, filteredAndSorted.length)} of{" "}
            {filteredAndSorted.length}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-raised border border-line text-xs text-chalk hover:border-volt transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>

            <span className="text-xs font-mono text-mute px-1">
              {safePage} / {totalPages}
            </span>

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-raised border border-line text-xs text-chalk hover:border-volt transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}