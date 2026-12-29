"use client";

import { useState, useRef } from "react";
import { ExternalLink, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createResource, deleteResource } from "./actions";

type Resource = {
  id: string;
  title: string;
  category: string;
  drive_url: string;
  created_at: string;
};

const CATEGORIES = ["PRD", "Roadmap", "Design", "Legal", "Folder", "Other"];

export default function DocsClient({
  resources,
  canManage,
}: {
  resources: Resource[];
  canManage: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(false);

  const filtered =
    filter === "all"
      ? resources
      : resources.filter((r) => r.category === filter);

  const handleCreate = async (formData: FormData) => {
    setLoading(true);
    const res = await createResource(formData);
    setLoading(false);

    if (res?.error) {
      toast.error(res.error);
    } else {
      toast.success("Resource added.");
      formRef.current?.reset();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await deleteResource(id);
    if (res?.error) {
      toast.error(res.error);
    } else {
      toast.success("Resource deleted.");
    }
  };

  return (
    <div className="space-y-6">
      {canManage && (
        <form ref={formRef} action={handleCreate} className="panel p-6 space-y-4">
          <h2 className="text-lg font-medium text-chalk">Add Drive Resource</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="readout block">Title</label>
              <input
                name="title"
                required
                placeholder="e.g., APTA PRD v1"
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              />
            </div>

            <div className="space-y-1.5">
              <label className="readout block">Category</label>
              <select
                name="category"
                defaultValue="PRD"
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="readout block">Google Drive / Doc URL</label>
              <input
                name="drive_url"
                type="url"
                required
                placeholder="https://drive.google.com/..."
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-volt text-ink font-medium text-sm hover:opacity-90 transition cursor-pointer disabled:opacity-50"
          >
            {loading ? "Saving..." : "Add Resource"}
          </button>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {["all", ...CATEGORIES].map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono uppercase tracking-wider transition cursor-pointer ${
              filter === cat
                ? "bg-volt text-ink font-medium"
                : "bg-panel border border-line text-mute hover:text-chalk"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {!filtered.length ? (
          <div className="panel p-6 md:col-span-2">
            <p className="text-sm text-mute">No documents found for this category.</p>
          </div>
        ) : (
          filtered.map((doc) => (
            <div
              key={doc.id}
              className="panel p-5 flex items-start justify-between gap-4 hover:bg-raised/40 transition"
            >
              <div className="space-y-1.5">
                <span className="readout px-2 py-0.5 rounded bg-volt-wash text-volt-ink inline-block">
                  {doc.category}
                </span>
                <p className="text-sm font-medium text-chalk">{doc.title}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={doc.drive_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-lg bg-raised border border-line text-volt-ink hover:border-volt transition"
                  title="Open in Google Drive"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
                {canManage && (
                  <button
                    onClick={() => handleDelete(doc.id)}
                    className="p-2 rounded-lg hover:bg-raised text-mute hover:text-alert transition cursor-pointer"
                    title="Delete resource"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}