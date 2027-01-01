"use client";

import { useState, useRef } from "react";
import { Trash2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { createDecision, deleteDecision } from "./actions";

type Decision = {
  id: string;
  title: string;
  decision: string;
  reasoning: string;
  category: string;
  created_at: string;
  approver?: { full_name: string } | null;
};

type ShippedTask = {
  id: string;
  title: string;
  project: string;
  assignee?: { full_name: string } | null;
};

export default function DecisionsClient({
  decisions,
  shippedTasks,
  canManage,
}: {
  decisions: Decision[];
  shippedTasks: ShippedTask[];
  canManage: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [tab, setTab] = useState<"decisions" | "changelog">("decisions");
  const [loading, setLoading] = useState(false);

  const handleCreate = async (formData: FormData) => {
    const title = String(formData.get("title") ?? "").trim();
    const category = String(formData.get("category") ?? "").trim();
    const decision = String(formData.get("decision") ?? "").trim();
    const reasoning = String(formData.get("reasoning") ?? "").trim();

    if (!title) {
      toast.error("Title is required.");
      return;
    }
    if (!category) {
      toast.error("Please select a category.");
      return;
    }
    if (!decision) {
      toast.error("Decision summary is required.");
      return;
    }
    if (!reasoning) {
      toast.error("Reasoning is required.");
      return;
    }

    setLoading(true);
    try {
      const res = await createDecision(formData);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success("Decision logged.");
        formRef.current?.reset();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await deleteDecision(id);
    if (res?.error) {
      toast.error(res.error);
    } else {
      toast.success("Decision deleted.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <button
          onClick={() => setTab("decisions")}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-mono uppercase tracking-wider transition cursor-pointer ${
            tab === "decisions"
              ? "bg-volt text-ink font-medium"
              : "bg-panel border border-line text-mute hover:text-chalk"
          }`}
        >
          Decision Log ({decisions.length})
        </button>
        <button
          onClick={() => setTab("changelog")}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-mono uppercase tracking-wider transition cursor-pointer ${
            tab === "changelog"
              ? "bg-volt text-ink font-medium"
              : "bg-panel border border-line text-mute hover:text-chalk"
          }`}
        >
          Shipped Changelog ({shippedTasks.length})
        </button>
      </div>

      {tab === "decisions" ? (
        <div className="space-y-6">
          {canManage && (
            <form ref={formRef} action={handleCreate} className="panel p-6 space-y-4">
              <h2 className="text-lg font-medium text-chalk">Log a Decision</h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5 md:col-span-2">
                  <label className="readout block">Title</label>
                  <input
                    name="title"
                    required
                    placeholder="e.g., Store avatars as 400x400 WebP in Supabase Storage"
                    className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="readout block">Category</label>
                  <select
                    name="category"
                    required
                    defaultValue="Product"
                    className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
                  >
                    <option value="Product">Product</option>
                    <option value="Engineering">Engineering</option>
                    <option value="Security">Security</option>
                    <option value="Design">Design</option>
                    <option value="Operations">Operations</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="readout block">What we decided</label>
                  <textarea
                    name="decision"
                    rows={2}
                    required
                    className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="readout block">Why (Reasoning)</label>
                  <textarea
                    name="reasoning"
                    rows={2}
                    required
                    className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 rounded-lg bg-volt text-ink font-medium text-sm hover:opacity-90 transition cursor-pointer disabled:opacity-50"
              >
                {loading ? "Saving..." : "Save Decision"}
              </button>
            </form>
          )}

          <div className="space-y-4">
            {!decisions.length ? (
              <div className="panel p-6">
                <p className="text-sm text-mute">No decisions logged yet.</p>
              </div>
            ) : (
              decisions.map((d) => (
                <div key={d.id} className="panel p-5 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="readout px-2 py-0.5 rounded bg-volt-wash text-volt-ink">
                          {d.category}
                        </span>
                        <h3 className="text-base font-semibold text-chalk">
                          {d.title}
                        </h3>
                      </div>
                      <p className="text-xs text-mute mt-1">
                        Approved by {d.approver?.full_name ?? "Leadership"} •{" "}
                        {new Date(d.created_at).toLocaleDateString("en-IN", {
                          dateStyle: "medium",
                        })}
                      </p>
                    </div>
                    {canManage && (
                      <button
                        onClick={() => handleDelete(d.id)}
                        className="p-1.5 rounded hover:bg-raised text-mute hover:text-alert transition cursor-pointer"
                        title="Delete decision"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm pt-1">
                    <div>
                      <p className="readout mb-1">Decision</p>
                      <p className="text-chalk/90">{d.decision}</p>
                    </div>
                    <div>
                      <p className="readout mb-1">Reasoning</p>
                      <p className="text-mute">{d.reasoning}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="panel p-6 space-y-4">
          <div>
            <h2 className="text-lg font-medium text-chalk">
              Completed Tasks (Shipped)
            </h2>
            <p className="text-xs text-mute mt-0.5">
              Auto-pulled from tasks marked <span className="text-chalk">done</span>.
            </p>
          </div>

          {!shippedTasks.length ? (
            <p className="text-sm text-mute">
              No completed tasks yet. Move a task to &quot;done&quot; in Tasks to see it here.
            </p>
          ) : (
            <div className="divide-y divide-line">
              {shippedTasks.map((t) => (
                <div
                  key={t.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-4 h-4 text-volt-ink shrink-0" />
                    <div>
                      <p className="text-sm text-chalk font-medium">{t.title}</p>
                      <p className="text-xs text-mute">
                        {t.assignee?.full_name ?? "Unassigned"}
                      </p>
                    </div>
                  </div>
                  <span className="readout px-2 py-0.5 rounded bg-raised text-mute">
                    {t.project}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}