"use client";

import { useState, useRef } from "react";
import { Trash2, ExternalLink } from "lucide-react";
import { createTask, updateTaskStatus, deleteTask } from "./actions";

type Member = {
  id: string;
  full_name: string;
  role: string;
};

type Task = {
  id: string;
  title: string;
  description: string | null;
  project: string;
  status: string;
  priority: string;
  due_date: string | null;
  doc_url: string | null;
  assignee_id: string | null;
  assignee?: { full_name: string } | null;
};

const STATUS_OPTIONS = ["todo", "in_progress", "review", "done"];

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
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const canCreate = ["owner", "co_founder", "lead"].includes(currentMember.role);
  const canDelete = ["owner", "co_founder"].includes(currentMember.role);

  const filteredTasks =
    filter === "all" ? tasks : tasks.filter((t) => t.status === filter);

  const handleCreate = async (formData: FormData) => {
    setLoading(true);
    setError("");
    const res = await createTask(formData);
    setLoading(false);

    if (res?.error) {
      setError(res.error);
    } else {
      formRef.current?.reset();
    }
  };

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    setError("");
    const res = await updateTaskStatus(taskId, newStatus);
    if (res?.error) setError(res.error);
  };

  const handleDelete = async (taskId: string) => {
    setError("");
    const res = await deleteTask(taskId);
    if (res?.error) setError(res.error);
  };

  return (
    <div className="space-y-6">
      {canCreate && (
        <form ref={formRef} action={handleCreate} className="panel p-6 space-y-4">
          <h2 className="text-lg font-medium text-chalk">New Task</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                    {m.full_name} ({m.role.replace("_", " ")})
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
                disabled={loading}
                className="w-full py-2 px-4 rounded-lg bg-volt text-ink font-medium text-sm hover:opacity-90 transition cursor-pointer disabled:opacity-50"
              >
                {loading ? "Adding..." : "Add Task"}
              </button>
            </div>
          </div>

          {error && <p className="text-xs text-alert">{error}</p>}
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {["all", ...STATUS_OPTIONS].map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono uppercase tracking-wider transition cursor-pointer ${
              filter === status
                ? "bg-volt text-ink font-medium"
                : "bg-panel border border-line text-mute hover:text-chalk"
            }`}
          >
            {status.replace("_", " ")}
          </button>
        ))}
      </div>

      {/* Tasks List */}
      <div className="panel overflow-hidden">
        {!filteredTasks.length ? (
          <p className="text-sm text-mute p-6">No tasks match this filter.</p>
        ) : (
          <div className="divide-y divide-line">
            {filteredTasks.map((task) => {
              const canEditStatus =
                canCreate || task.assignee_id === currentMember.id;

              return (
                <div
                  key={task.id}
                  className="p-4 md:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-raised/40 transition"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium text-chalk">
                        {task.title}
                      </p>
                      <span className="readout px-2 py-0.5 rounded bg-raised text-mute">
                        {task.project}
                      </span>
                      <span
                        className={`readout px-2 py-0.5 rounded ${
                          task.priority === "high"
                            ? "bg-alert/15 text-alert"
                            : "bg-volt-wash text-volt-ink"
                        }`}
                      >
                        {task.priority}
                      </span>
                    </div>
                    <p className="text-xs text-mute">
                      Assignee:{" "}
                      <span className="text-chalk">
                        {task.assignee?.full_name ?? "Unassigned"}
                      </span>
                      {task.due_date ? ` • Due ${task.due_date}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {task.doc_url && (
                      <a
                        href={task.doc_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded hover:bg-raised text-volt-ink"
                        title="Open linked doc"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}

                    <select
                      value={task.status}
                      disabled={!canEditStatus}
                      onChange={(e) =>
                        handleStatusChange(task.id, e.target.value)
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-raised border border-line text-xs font-mono uppercase text-chalk focus:outline-none focus:border-volt disabled:opacity-60"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s.replace("_", " ")}
                        </option>
                      ))}
                    </select>

                    {canDelete && (
                      <button
                        onClick={() => handleDelete(task.id)}
                        className="p-1.5 rounded hover:bg-raised text-mute hover:text-alert transition cursor-pointer"
                        title="Delete task"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}   