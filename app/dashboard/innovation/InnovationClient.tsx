"use client";

import { useState, useRef } from "react";
import { Lightbulb, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createInnovation,
  updateInnovationStatus,
  deleteInnovation,
} from "./actions";

type Innovation = {
  id: string;
  title: string;
  problem: string;
  idea: string;
  tags: string[];
  status: string;
  created_at: string;
  author?: { full_name: string; department: string } | null;
};

const STATUS_OPTIONS = ["open", "exploring", "planned", "shipped"];

export default function InnovationClient({
  ideas,
  canReview,
  canDelete,
}: {
  ideas: Innovation[];
  canReview: boolean;
  canDelete: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(false);

  const visible =
    filter === "all" ? ideas : ideas.filter((i) => i.status === filter);

  const handleCreate = async (formData: FormData) => {
    const title = String(formData.get("title") ?? "").trim();
    const problem = String(formData.get("problem") ?? "").trim();
    const idea = String(formData.get("idea") ?? "").trim();
    const tagsRaw = String(formData.get("tags") ?? "").trim();
    const tags = tagsRaw
      ? tagsRaw
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    if (!title) {
      toast.error("Idea title is required.");
      return;
    }
    if (!problem) {
      toast.error("Problem statement is required.");
      return;
    }
    if (!idea) {
      toast.error("Proposed idea is required.");
      return;
    }
    if (tags.length === 0) {
      toast.error("Please add at least one tag.");
      return;
    }

    setLoading(true);
    try {
      const res = await createInnovation(formData);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success("Idea posted to Innovation Lane.");
        formRef.current?.reset();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id: string, status: string) => {
    const res = await updateInnovationStatus(id, status);
    if (res?.error) {
      toast.error(res.error);
    } else {
      toast.success(`Idea status updated to ${status}.`);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await deleteInnovation(id);
    if (res?.error) {
      toast.error(res.error);
    } else {
      toast.success("Idea deleted.");
    }
  };

  return (
    <div className="space-y-6">
      <form ref={formRef} action={handleCreate} className="panel p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-volt-ink" />
          <h2 className="text-lg font-medium text-chalk">Pitch an R&D Idea</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="readout block">Idea Title</label>
            <input
              name="title"
              required
              placeholder="e.g., Auto-generate interview follow-up tips"
              className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
            />
          </div>
          <div className="space-y-1.5">
            <label className="readout block">Tags (comma separated)</label>
            <input
              name="tags"
              required
              placeholder="ai, ux, apta, automation"
              className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="readout block">Problem we are solving</label>
            <textarea
              name="problem"
              rows={2}
              required
              placeholder="What friction, bug, or gap did you notice?"
              className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
            />
          </div>
          <div className="space-y-1.5">
            <label className="readout block">Proposed Idea / Solution</label>
            <textarea
              name="idea"
              rows={2}
              required
              placeholder="How could we build or experiment with this?"
              className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 rounded-lg bg-volt text-ink font-medium text-sm hover:opacity-90 transition cursor-pointer disabled:opacity-50"
        >
          {loading ? "Posting..." : "Post to Innovation Lane"}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        {["all", ...STATUS_OPTIONS].map((st) => (
          <button
            key={st}
            onClick={() => setFilter(st)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono uppercase tracking-wider transition cursor-pointer ${
              filter === st
                ? "bg-volt text-ink font-medium"
                : "bg-panel border border-line text-mute hover:text-chalk"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4">
        {!visible.length ? (
          <div className="panel p-6">
            <p className="text-sm text-mute">No ideas in this lane yet.</p>
          </div>
        ) : (
          visible.map((item) => (
            <div key={item.id} className="panel p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-chalk">
                    {item.title}
                  </h3>
                  <p className="text-xs text-mute mt-0.5">
                    Pitched by {item.author?.full_name ?? "Team"} (
                    {item.author?.department ?? "DDev"}) •{" "}
                    {new Date(item.created_at).toLocaleDateString("en-IN", {
                      dateStyle: "medium",
                    })}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {canReview ? (
                    <select
                      value={item.status}
                      onChange={(e) =>
                        handleStatusChange(item.id, e.target.value)
                      }
                      className="px-2.5 py-1 rounded bg-raised border border-line text-xs font-mono uppercase text-chalk focus:outline-none focus:border-volt"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="readout px-2 py-0.5 rounded bg-volt-wash text-volt-ink">
                      {item.status}
                    </span>
                  )}

                  {canDelete && (
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 rounded hover:bg-raised text-mute hover:text-alert transition cursor-pointer"
                      title="Delete idea"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="readout mb-1">Problem</p>
                  <p className="text-mute">{item.problem}</p>
                </div>
                <div>
                  <p className="readout mb-1">Idea</p>
                  <p className="text-chalk/90">{item.idea}</p>
                </div>
              </div>

              {item.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="readout px-2 py-0.5 rounded bg-raised text-volt-ink"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}