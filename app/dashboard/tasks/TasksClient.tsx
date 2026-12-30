"use client";

import { useState, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Trash2,
  ExternalLink,
  Loader2,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import MemberAvailabilityTable from "@/components/MemberAvailabilityTable";
import {
  createTask,
  deleteTask,
  advanceTaskStatus,
  reviewTask,
} from "./actions";

const MAX_DESCRIPTION_WORDS = 50;
const PAGE_SIZE = 5;

const ROLE_RANK: Record<string, number> = {
  intern: 1,
  member: 2,
  lead: 3,
  co_founder: 4,
  owner: 5,
};

type Member = {
  id: string;
  full_name: string;
  role: string;
  team?: string | null;
  availability_status?: string | null;
  leave_return_date?: string | null;
};

type Task = {
  id: string;
  title: string;
  description: string | null;
  project: string;
  status: string;
  priority: string;
  due_date: string | null;
  created_at: string;
  doc_url: string | null;
  assignee_id: string | null;
  created_by: string | null;
  review_comment: string | null;
  assignee?: { full_name: string } | null;
  creator?: { full_name: string; role: string } | null;
};

const STATUS_OPTIONS = ["todo", "in_progress", "review", "redo", "done"];

function countWords(text: string) {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function formatAvailabilityLabel(status?: string | null) {
  if (status === "working") return "Working";
  if (status === "busy_pa") return "Busy (P/A)";
  if (status === "leave") return "Leave";
  return "Available";
}

export default function TasksClient({
  tasks,
  members,
  currentMember,
}: {
  tasks: Task[];
  members: Member[];
  currentMember: { id: string; role: string };
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [view, setView] = useState<"tasks" | "availability">("tasks");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [commentTaskId, setCommentTaskId] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState("");

  const role = currentMember.role?.trim().toLowerCase() ?? "";
  const canCreate = ["owner", "co_founder", "lead"].includes(role);
  const canDelete = ["owner", "co_founder"].includes(role);

  const descWordCount = countWords(description);
  const isOverLimit = descWordCount > MAX_DESCRIPTION_WORDS;

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tasks.filter((t) => {
      if (filter !== "all" && t.status !== filter) return false;
      if (!query) return true;

      const title = t.title?.toLowerCase() ?? "";
      const desc = t.description?.toLowerCase() ?? "";
      const project = t.project?.toLowerCase() ?? "";
      const assigneeName =
        (
          t.assignee?.full_name ??
          members.find((m) => m.id === t.assignee_id)?.full_name ??
          ""
        ).toLowerCase();
      const creatorName = (t.creator?.full_name ?? "").toLowerCase();

      return (
        title.includes(query) ||
        desc.includes(query) ||
        project.includes(query) ||
        assigneeName.includes(query) ||
        creatorName.includes(query)
      );
    });
  }, [tasks, members, filter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedTasks = filteredTasks.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  const handleFilterChange = (status: string) => {
    setFilter(status);
    setPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const availabilityRows = members.map((m) => ({
    id: m.id,
    full_name: m.full_name,
    team: m.team ?? null,
    availability_status: m.availability_status ?? null,
    leave_return_date: m.leave_return_date ?? null,
    open_tasks_count: tasks.filter(
      (t) => t.assignee_id === m.id && t.status !== "done"
    ).length,
  }));

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isOverLimit) {
      toast.error(`Description cannot exceed ${MAX_DESCRIPTION_WORDS} words.`);
      return;
    }

    const formData = new FormData(e.currentTarget);
    setLoading(true);
    const res = await createTask(formData);
    setLoading(false);

    if (res?.error) {
      toast.error(res.error);
    } else {
      toast.success("Task created.");
      formRef.current?.reset();
      setDescription("");
      setPage(1);
      router.refresh();
    }
  };

  const handleAdvance = async (taskId: string, comment?: string) => {
    setBusyTaskId(taskId);
    const res = await advanceTaskStatus(taskId, comment);
    setBusyTaskId(null);

    if (res?.error) {
      toast.error(res.error);
      return;
    }

    toast.success("Task status updated.");
    setCommentTaskId(null);
    setReviewNote("");
    router.refresh();
  };

  const handleReview = async (
    taskId: string,
    decision: "accept" | "decline"
  ) => {
    setBusyTaskId(taskId);
    const res = await reviewTask(taskId, decision);
    setBusyTaskId(null);

    if (res?.error) {
      toast.error(res.error);
    } else {
      toast.success(
        decision === "accept"
          ? "Task accepted and marked Done."
          : "Task declined and sent to Redo."
      );
      router.refresh();
    }
  };

  const handleDelete = async (taskId: string) => {
    const res = await deleteTask(taskId);
    if (res?.error) {
      toast.error(res.error);
    } else {
      toast.success("Task deleted.");
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      {canCreate && (
        <form
          ref={formRef}
          onSubmit={handleCreate}
          className="panel p-6 space-y-4"
        >
          <h2 className="text-lg font-medium text-chalk">New Task</h2>

          <fieldset
            disabled={loading}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 disabled:opacity-60"
          >
            <div className="space-y-1.5 lg:col-span-2">
              <label className="readout block">Title</label>
              <input
                name="title"
                required
                placeholder="e.g., Build AI Scorecard endpoint"
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              />
            </div>

            <div className="space-y-1.5">
              <label className="readout block">Project</label>
              <input
                name="project"
                defaultValue="APTA"
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              />
            </div>

            <div className="space-y-1.5 lg:col-span-3">
              <div className="flex items-center justify-between">
                <label className="readout block">Description</label>
                <span
                  className={`text-[11px] font-mono ${
                    isOverLimit ? "text-red-400" : "text-mute"
                  }`}
                >
                  {descWordCount} / {MAX_DESCRIPTION_WORDS} words
                </span>
              </div>
              <textarea
                name="description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly explain the task scope and expected output..."
                className={`w-full px-3 py-2 rounded-lg bg-raised border text-sm text-chalk focus:outline-none ${
                  isOverLimit
                    ? "border-red-500 focus:border-red-500"
                    : "border-line focus:border-volt"
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="readout block">Assignee</label>
              <select
                name="assignee_id"
                defaultValue=""
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.full_name} ({m.role.replace("_", " ")} •{" "}
                    {formatAvailabilityLabel(m.availability_status)})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="readout block">Priority</label>
              <select
                name="priority"
                defaultValue="medium"
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="readout block">Due Date</label>
              <input
                name="due_date"
                type="date"
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              />
            </div>

            <div className="space-y-1.5 lg:col-span-2">
              <label className="readout block">Drive / Doc Link (optional)</label>
              <input
                name="doc_url"
                type="url"
                placeholder="https://docs.google.com/..."
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={loading || isOverLimit}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-volt text-ink font-medium text-sm hover:opacity-90 transition cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Add Task"
                )}
              </button>
            </div>
          </fieldset>
        </form>
      )}

      {/* View Switcher & Status Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-lg bg-raised border border-line">
          <button
            type="button"
            onClick={() => setView("tasks")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
              view === "tasks"
                ? "bg-volt text-ink"
                : "text-mute hover:text-chalk"
            }`}
          >
            Tasks
          </button>
          <button
            type="button"
            onClick={() => setView("availability")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
              view === "availability"
                ? "bg-volt text-ink"
                : "text-mute hover:text-chalk"
            }`}
          >
            Team Availability
          </button>
        </div>

        {view === "tasks" && (
          <div className="flex flex-wrap items-center gap-2">
            {["all", ...STATUS_OPTIONS].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => handleFilterChange(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono uppercase tracking-wider transition cursor-pointer ${
                  filter === status
                    ? status === "redo"
                      ? "bg-red-500 text-white font-medium"
                      : "bg-volt text-ink font-medium"
                    : "bg-panel border border-line text-mute hover:text-chalk"
                }`}
              >
                {status.replace("_", " ")}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Search Bar (Tasks view) */}
      {view === "tasks" && (
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-mute absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search by task title, description, or member name..."
            aria-label="Search tasks by title, description, or member name"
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
      )}

      {/* Tasks Table OR Team Availability Table */}
      {view === "availability" ? (
        <MemberAvailabilityTable members={availabilityRows} />
      ) : (
        <div className="panel overflow-hidden">
          {!filteredTasks.length ? (
            <p className="text-sm text-mute p-6">
              {search.trim()
                ? `No tasks found matching "${search}".`
                : "No tasks match this filter."}
            </p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[1050px]">
                  <thead>
                    <tr className="border-b border-line bg-raised/40">
                      <th className="py-3 px-4 readout font-medium w-14">
                        Sl. No.
                      </th>
                      <th className="py-3 px-4 readout font-medium">Task</th>
                      <th className="py-3 px-4 readout font-medium w-56">
                        Description
                      </th>
                      <th className="py-3 px-4 readout font-medium">
                        Assigned To
                      </th>
                      <th className="py-3 px-4 readout font-medium">
                        Assigned By
                      </th>
                      <th className="py-3 px-4 readout font-medium">
                        Assigned On
                      </th>
                      <th className="py-3 px-4 readout font-medium">
                        Deadline
                      </th>
                      <th className="py-3 px-4 readout font-medium">Status</th>
                      <th className="py-3 px-4 readout font-medium text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {paginatedTasks.map((task, idx) => {
                      const isRedo = task.status === "redo";
                      const isAssignee = task.assignee_id === currentMember.id;
                      const isCreator = task.created_by === currentMember.id;
                      const hasHigherRank =
                        (ROLE_RANK[role] ?? 0) >
                        (ROLE_RANK[task.creator?.role ?? ""] ?? 0);
                      const canReview = isCreator || hasHigherRank;
                      const canActivateReviewButtons =
                        task.status === "review" && canReview;
                      const isBusy = busyTaskId === task.id;

                      return (
                        <tr
                          key={task.id}
                          className={`align-top transition ${
                            isRedo
                              ? "bg-red-500/5 border-l-2 border-l-red-500"
                              : "hover:bg-raised/30"
                          }`}
                        >
                          <td className="py-3.5 px-4 text-xs font-mono text-mute">
                            {startIndex + idx + 1}
                          </td>

                          <td className="py-3.5 px-4 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-sm font-medium text-chalk">
                                {task.title}
                              </p>
                              {task.doc_url && (
                                <a
                                  href={task.doc_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-volt-ink hover:opacity-80"
                                  title="Open linked doc"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="readout px-1.5 py-0.5 rounded bg-raised text-mute text-[10px]">
                                {task.project}
                              </span>
                              <span
                                className={`readout px-1.5 py-0.5 rounded text-[10px] ${
                                  task.priority === "high"
                                    ? "bg-alert/15 text-alert"
                                    : "bg-volt-wash text-volt-ink"
                                }`}
                              >
                                {task.priority}
                              </span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-xs text-mute leading-relaxed max-w-[240px]">
                            {task.description ? (
                              <p className="break-words">{task.description}</p>
                            ) : (
                              <span>—</span>
                            )}
                            {task.review_comment && (
                              <p className="mt-1.5 text-[11px] text-chalk/80">
                                <span className="font-medium">Note:</span>{" "}
                                {task.review_comment}
                              </p>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-xs text-chalk whitespace-nowrap">
                            {task.assignee?.full_name ?? "Unassigned"}
                          </td>

                          <td className="py-3.5 px-4 text-xs text-mute whitespace-nowrap">
                            {task.creator?.full_name ?? "—"}
                          </td>

                          <td className="py-3.5 px-4 text-xs text-mute whitespace-nowrap font-mono">
                            {formatDate(task.created_at)}
                          </td>

                          <td className="py-3.5 px-4 text-xs text-mute whitespace-nowrap font-mono">
                            {formatDate(task.due_date)}
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex flex-col gap-1.5 items-start">
                              <span
                                className={`px-2.5 py-1 rounded text-[11px] font-mono uppercase tracking-wider border ${
                                  task.status === "redo"
                                    ? "border-red-500 bg-red-500/15 text-red-400 font-semibold"
                                    : task.status === "done"
                                    ? "border-volt/50 bg-volt-wash text-volt-ink"
                                    : task.status === "review"
                                    ? "border-amber-400/50 bg-amber-400/10 text-amber-300"
                                    : "border-line bg-panel text-mute"
                                }`}
                              >
                                {task.status.replace("_", " ")}
                              </span>

                              {/* Assignee one-step forward control */}
                              {isAssignee &&
                                (task.status === "todo" ||
                                  task.status === "redo") && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleAdvance(task.id)}
                                    className="text-[11px] font-medium text-volt-ink hover:underline cursor-pointer disabled:opacity-50"
                                  >
                                    {task.status === "redo"
                                      ? "Restart Task →"
                                      : "Start Task →"}
                                  </button>
                                )}

                              {isAssignee &&
                                task.status === "in_progress" &&
                                commentTaskId !== task.id && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                      setCommentTaskId(task.id);
                                      setReviewNote("");
                                    }}
                                    className="text-[11px] font-medium text-volt-ink hover:underline cursor-pointer disabled:opacity-50"
                                  >
                                    Submit for Review →
                                  </button>
                                )}

                              {isAssignee &&
                                task.status === "in_progress" &&
                                commentTaskId === task.id && (
                                  <div className="flex flex-col gap-1.5 w-48 mt-1">
                                    <textarea
                                      rows={2}
                                      value={reviewNote}
                                      onChange={(e) =>
                                        setReviewNote(e.target.value)
                                      }
                                      placeholder="Add review note..."
                                      className="w-full rounded border border-line bg-ink px-2 py-1 text-[11px] text-chalk focus:outline-none focus:border-volt"
                                    />
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => setCommentTaskId(null)}
                                        className="text-[10px] text-mute hover:text-chalk"
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() =>
                                          handleAdvance(task.id, reviewNote)
                                        }
                                        className="px-2 py-0.5 rounded bg-volt text-ink text-[10px] font-semibold disabled:opacity-50"
                                      >
                                        Send
                                      </button>
                                    </div>
                                  </div>
                                )}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                disabled={!canActivateReviewButtons || isBusy}
                                onClick={() => handleReview(task.id, "accept")}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-volt text-void hover:opacity-90 transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                disabled={!canActivateReviewButtons || isBusy}
                                onClick={() => handleReview(task.id, "decline")}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-red-500/60 text-red-400 hover:bg-red-500/10 transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                              >
                                Decline
                              </button>

                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => handleDelete(task.id)}
                                  className="p-1.5 rounded hover:bg-raised text-mute hover:text-alert transition cursor-pointer"
                                  title="Delete task"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              {totalPages > 1 && (
                <div className="px-6 py-3 border-t border-line flex items-center justify-between gap-3">
                  <p className="text-xs text-mute font-mono">
                    Showing {startIndex + 1}–
                    {Math.min(startIndex + PAGE_SIZE, filteredTasks.length)} of{" "}
                    {filteredTasks.length}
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
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                      disabled={safePage === totalPages}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-raised border border-line text-xs text-chalk hover:border-volt transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Next
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}