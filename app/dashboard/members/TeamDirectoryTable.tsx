"use client";

import { useState, useMemo } from "react";
import { Search, X, ChevronLeft, ChevronRight } from "lucide-react";
import MemberRowActions from "./MemberRowActions";

const PAGE_SIZE = 5;

const ORG_ROLE_RANK: Record<string, number> = {
  owner: 1,
  founder: 1,
  co_founder: 2,
  lead: 3,
  member: 4,
  intern: 5,
};

function getRoleRank(role?: string | null) {
  const key = role?.trim().toLowerCase() ?? "";
  return ORG_ROLE_RANK[key] ?? 99;
}

function getStatusBadge(status: string | null, isActive: boolean) {
  if (!isActive) {
    return { label: "Deactivated", className: "bg-alert/15 text-alert" };
  }
  switch (status) {
    case "working":
      return { label: "Working", className: "bg-sky-500/15 text-sky-300" };
    case "busy_pa":
      return { label: "Busy (P/A)", className: "bg-amber-500/15 text-amber-300" };
    case "leave":
      return { label: "Leave", className: "bg-alert/15 text-alert" };
    default:
      return { label: "Available", className: "bg-volt-wash text-volt-ink" };
  }
}

export type DirectoryMember = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  department: string | null;
  team: string | null;
  availability_status: string | null;
  is_active: boolean;
  must_change_password: boolean;
};

export default function TeamDirectoryTable({
  members,
  currentMemberId,
}: {
  members: DirectoryMember[];
  currentMemberId: string;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const filteredAndSortedMembers = useMemo(() => {
    const query = search.trim().toLowerCase();

    const filtered = query
      ? members.filter((m) => {
          const name = (m.full_name ?? "").toLowerCase();
          const email = (m.email ?? "").toLowerCase();
          return name.includes(query) || email.includes(query);
        })
      : members;

    return [...filtered].sort((a, b) => {
      const rankDiff = getRoleRank(a.role) - getRoleRank(b.role);
      if (rankDiff !== 0) return rankDiff;

      return (a.full_name ?? "").localeCompare(b.full_name ?? "", undefined, {
        sensitivity: "base",
      });
    });
  }, [members, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSortedMembers.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedMembers = filteredAndSortedMembers.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  return (
    <div className="panel overflow-hidden">
      <div className="px-6 py-4 border-b border-line space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-medium text-chalk">Team Directory</h2>
          <span className="readout">
            {filteredAndSortedMembers.length} total
          </span>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-mute absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search by name or email..."
            aria-label="Search team directory by name or email"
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
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line text-left">
              <th className="py-3 px-4 readout">Name</th>
              <th className="py-3 px-4 readout">Department</th>
              <th className="py-3 px-4 readout">Team</th>
              <th className="py-3 px-4 readout">Email</th>
              <th className="py-3 px-4 readout">Status</th>
              <th className="py-3 px-4 readout">Role / Kill Switch</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {!paginatedMembers.length ? (
              <tr>
                <td colSpan={6} className="py-8 px-4 text-center text-xs text-mute">
                  {search.trim()
                    ? `No members found matching "${search}".`
                    : "No team members found."}
                </td>
              </tr>
            ) : (
              paginatedMembers.map((m) => {
                const badge = getStatusBadge(m.availability_status, m.is_active);
                return (
                  <tr key={m.id} className="hover:bg-raised/40 transition">
                    <td className="py-4 px-4 whitespace-nowrap">
                      <p className="text-sm font-medium text-chalk">
                        {m.full_name}
                      </p>
                    </td>
                    <td className="py-4 px-4 text-sm text-mute whitespace-nowrap">
                      {m.department}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="readout px-2 py-0.5 rounded bg-raised text-chalk/90">
                        {m.team || "—"}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-xs text-mute font-mono whitespace-nowrap">
                      {m.email}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={`readout px-2 py-0.5 rounded ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        {m.must_change_password && (
                          <span className="text-[11px] text-alert">
                            Password reset pending
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <MemberRowActions
                        memberId={m.id}
                        email={m.email}
                        role={m.role}
                        isActive={m.is_active}
                        isSelf={m.id === currentMemberId}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="px-6 py-3 border-t border-line flex items-center justify-between gap-3">
          <p className="text-xs text-mute font-mono">
            Showing {startIndex + 1}–
            {Math.min(startIndex + PAGE_SIZE, filteredAndSortedMembers.length)} of{" "}
            {filteredAndSortedMembers.length}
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