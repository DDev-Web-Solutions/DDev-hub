"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowDown,
  CheckCircle2,
  Clock,
  Circle,
  AlertCircle,
  Plus,
  Trash2,
  User,
  Calendar,
} from "lucide-react";
import { toast } from "sonner";
import {
  createRoadmapItem,
  updateRoadmapItemStatus,
  deleteRoadmapItem,
} from "./actions";

type RoadmapStatus = "completed" | "in_progress" | "pending" | "blocked";

type RoadmapItem = {
  id: string;
  project: string;
  phase: string;
  title: string;
  description: string | null;
  status: RoadmapStatus;
  order_index: number;
  assignee_id: string | null;
  due_date: string | null;
  assignee?: { id: string; full_name: string; team: string | null } | null;
};

type Member = {
  id: string;
  full_name: string;
  role: string;
  team: string | null;
};

const STATUS_META: Record<
  RoadmapStatus,
  {
    label: string;
    badgeClass: string;
    borderClass: string;
    arrowClass: string;
    icon: React.ReactNode;
  }
> = {
  completed: {
    label: "Completed",
    badgeClass: "bg-volt-wash text-volt-ink",
    borderClass: "border-volt/60",
    arrowClass: "text-volt",
    icon: <CheckCircle2 className="w-4 h-4 text-volt-ink" />,
  },
  in_progress: {
    label: "In Progress",
    badgeClass: "bg-sky-500/15 text-sky-300",
    borderClass: "border-sky-400/60",
    arrowClass: "text-sky-400",
    icon: <Clock className="w-4 h-4 text-sky-400" />,
  },
  pending: {
    label: "Pending",
    badgeClass: "bg-raised text-mute",
    borderClass: "border-line",
    arrowClass: "text-mute",
    icon: <Circle className="w-4 h-4 text-mute" />,
  },
  blocked: {
    label: "Blocked",
    badgeClass: "bg-alert/15 text-alert",
    borderClass: "border-alert/60",
    arrowClass: "text-alert",
    icon: <AlertCircle className="w-4 h-4 text-alert" />,
  },
};

function formatDate(dateStr: string | null) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

export default function RoadmapClient({
  items,
  members,
  currentMember,
}: {
  items: RoadmapItem[];
  members: Member[];
  currentMember: { id: string; role: string };
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  const [filter, setFilter] = useState<"all" | RoadmapStatus>("all");
  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const canManage = ["owner", "co_founder", "founder", "lead"].includes(
    currentMember.role
  );
  const canDelete = ["owner", "co_founder", "founder"].includes(
    currentMember.role
  );

  const total = items.length;
  const completedCount = items.filter((i) => i.status === "completed").length;
  const inProgressCount = items.filter((i) => i.status === "in_progress").length;
  const pendingCount = items.filter((i) => i.status === "pending").length;
  const progressPct = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  const filteredItems =
    filter === "all" ? items : items.filter((i) => i.status === filter);

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    const formData = new FormData(e.currentTarget);
    const res = await createRoadmapItem(formData);
    setSaving(false);

    if (res?.error) {
      toast.error(res.error);
    } else {
      toast.success("Milestone added to APTA by DDev roadmap.");
      formRef.current?.reset();
      setShowAddForm(false);
      router.refresh();
    }
  };

  const handleStatusChange = async (id: string, nextStatus: RoadmapStatus) => {
    setBusyId(id);
    const res = await updateRoadmapItemStatus(id, nextStatus);
    setBusyId(null);

    if (res?.error) {
      toast.error(res.error);
    } else {
      toast.success("Milestone status updated.");
      router.refresh();
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    const res = await deleteRoadmapItem(id);
    setBusyId(null);

    if (res?.error) {
      toast.error(res.error);
    } else {
      toast.success("Milestone removed.");
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Progress Overview */}
      <div className="panel p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="readout px-2.5 py-1 rounded bg-volt-wash text-volt-ink">
              APTA by DDev
            </span>
            <h1 className="text-2xl font-semibold text-chalk mt-2">
              Product Roadmap
            </h1>
            <p className="text-xs text-mute mt-1">
              Visual milestone flow showing completed work, pending phases, and owners.
            </p>
          </div>

          {canManage && (
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-volt text-ink text-sm font-medium hover:opacity-90 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {showAddForm ? "Close Form" : "Add Milestone"}
            </button>
          )}
        </div>

        {/* Progress Bar */}
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-mute">
              Overall Progress:{" "}
              <span className="text-chalk font-medium">
                {completedCount} of {total} completed
              </span>{" "}
              ({inProgressCount} in progress, {pendingCount} pending)
            </span>
            <span className="font-mono text-volt-ink font-medium">
              {progressPct}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-raised overflow-hidden">
            <div
              className="h-full bg-volt transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Add Milestone Form (Founders / Leads) */}
      {showAddForm && canManage && (
        <form ref={formRef} onSubmit={handleCreate} className="panel p-6 space-y-4">
          <h2 className="text-lg font-medium text-chalk">New Roadmap Milestone</h2>

          <fieldset
            disabled={saving}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 disabled:opacity-60"
          >
            <div className="space-y-1.5">
              <label className="readout block">Phase Label</label>
              <input
                name="phase"
                required
                placeholder="e.g., Phase 6"
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              />
            </div>

            <div className="space-y-1.5 lg:col-span-2">
              <label className="readout block">Title</label>
              <input
                name="title"
                required
                placeholder="e.g., Resume Parser & Feedback Engine"
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              />
            </div>

            <div className="space-y-1.5 lg:col-span-3">
              <label className="readout block">Description</label>
              <textarea
                name="description"
                rows={2}
                placeholder="Briefly describe what this phase covers..."
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              />
            </div>

            <div className="space-y-1.5">
              <label className="readout block">Assigned To</label>
              <select
                name="assignee_id"
                defaultValue=""
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.full_name} {m.team ? `(${m.team})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="readout block">Status</label>
              <select
                name="status"
                defaultValue="pending"
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="blocked">Blocked</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="readout block">Target Date</label>
              <input
                name="due_date"
                type="date"
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              />
            </div>

            <div className="space-y-1.5">
              <label className="readout block">Order Index</label>
              <input
                name="order_index"
                type="number"
                defaultValue={items.length + 1}
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              />
            </div>

            <div className="flex items-end lg:col-span-2">
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-volt text-ink font-medium text-sm hover:opacity-90 transition cursor-pointer"
              >
                {saving ? "Adding..." : "Save Milestone"}
              </button>
            </div>
          </fieldset>
        </form>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "completed", "in_progress", "pending", "blocked"] as const).map(
          (key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`readout px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                filter === key
                  ? "bg-volt text-ink border-volt font-medium"
                  : "bg-panel border-line text-mute hover:text-chalk"
              }`}
            >
              {key.replace("_", " ")}
            </button>
          )
        )}
      </div>

      {/* Visual Arrow-Connected Roadmap Flow */}
      {filteredItems.length === 0 ? (
        <div className="panel p-8 text-center text-sm text-mute">
          No roadmap milestones match this filter.
        </div>
      ) : (
        <div className="panel p-6">
          <div className="flex flex-col lg:flex-row lg:items-stretch lg:overflow-x-auto pb-4 gap-3 lg:gap-0">
            {filteredItems.map((item, idx) => {
              const meta = STATUS_META[item.status] ?? STATUS_META.pending;
              const isLast = idx === filteredItems.length - 1;
              const canEditStatus =
                canManage || item.assignee_id === currentMember.id;
              const isBusy = busyId === item.id;

              return (
                <div
                  key={item.id}
                  className="flex flex-col lg:flex-row items-center shrink-0"
                >
                  {/* Milestone Node Card */}
                  <div
                    className={`w-full lg:w-72 h-full rounded-xl bg-raised/60 border p-5 flex flex-col justify-between gap-4 transition ${meta.borderClass}`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="readout text-[10px] text-mute">
                          {item.phase}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 readout text-[10px] px-2 py-0.5 rounded ${meta.badgeClass}`}
                        >
                          {meta.icon}
                          {meta.label}
                        </span>
                      </div>

                      <h3 className="text-base font-semibold text-chalk leading-snug">
                        {item.title}
                      </h3>

                      {item.description && (
                        <p className="text-xs text-mute leading-relaxed">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <div className="space-y-3 pt-3 border-t border-line">
                      {/* Assignee & Due Date */}
                      <div className="flex flex-col gap-1.5 text-xs">
                        <div className="flex items-center gap-2 text-chalk">
                          <User className="w-3.5 h-3.5 text-mute shrink-0" />
                          <span className="truncate">
                            {item.assignee?.full_name ?? "Unassigned"}
                          </span>
                          {item.assignee?.team && (
                            <span className="text-[10px] text-mute truncate">
                              ({item.assignee.team.replaceAll("_", " ")})
                            </span>
                          )}
                        </div>

                        {item.due_date && (
                          <div className="flex items-center gap-2 text-mute font-mono text-[11px]">
                            <Calendar className="w-3.5 h-3.5 shrink-0" />
                            <span>Target {formatDate(item.due_date)}</span>
                          </div>
                        )}
                      </div>

                      {/* Quick Status Switcher + Delete */}
                      <div className="flex items-center justify-between gap-2">
                        {canEditStatus ? (
                          <select
                            value={item.status}
                            disabled={isBusy}
                            onChange={(e) =>
                              handleStatusChange(
                                item.id,
                                e.target.value as RoadmapStatus
                              )
                            }
                            className="flex-1 px-2.5 py-1.5 rounded-lg bg-ink border border-line text-xs text-chalk focus:outline-none focus:border-volt cursor-pointer disabled:opacity-50"
                          >
                            <option value="pending">Pending</option>
                            <option value="in_progress">In Progress</option>
                            <option value="completed">Completed</option>
                            <option value="blocked">Blocked</option>
                          </select>
                        ) : (
                          <span className="text-[11px] text-mute">
                            View only
                          </span>
                        )}

                        {canDelete && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(item.id)}
                            title="Delete milestone"
                            className="p-1.5 rounded-lg text-mute hover:text-alert hover:bg-ink transition cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Connector Arrow between nodes */}
                  {!isLast && (
                    <div
                      className={`flex items-center justify-center py-2 lg:py-0 lg:px-3 ${meta.arrowClass}`}
                      aria-hidden="true"
                    >
                      <ArrowRight className="w-6 h-6 hidden lg:block" />
                      <ArrowDown className="w-6 h-6 lg:hidden" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}