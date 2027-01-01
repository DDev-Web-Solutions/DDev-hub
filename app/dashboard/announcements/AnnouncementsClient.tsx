"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Pin, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createAnnouncement, deleteAnnouncement } from "./actions";
import { DEPARTMENT_TAGS } from "@/lib/orgStructure";

type Announcement = {
  id: string;
  title: string;
  body: string;
  target_tags: string[];
  is_pinned: boolean;
  created_at: string;
  author?: { full_name: string } | null;
};

const TAG_OPTIONS = DEPARTMENT_TAGS;

function formatDateTime(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
}

export default function AnnouncementsClient({
  announcements,
  canPost,
}: {
  announcements: Announcement[];
  canPost: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(false);

  const visible =
    filter === "all"
      ? announcements
      : announcements.filter(
          (a) => a.target_tags.includes(filter) || a.target_tags.includes("all")
        );

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const title = String(formData.get("title") ?? "").trim();
    const body = String(formData.get("body") ?? "").trim();
    const tags = formData
      .getAll("tags")
      .map((t) => String(t).trim())
      .filter(Boolean);

    if (!title) {
      toast.error("Title is required.");
      return;
    }
    if (!body) {
      toast.error("Message is required.");
      return;
    }
    if (tags.length === 0) {
      toast.error("Please select at least one target tag.");
      return;
    }

    setLoading(true);
    try {
      const res = await createAnnouncement(formData);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success("Announcement published.");
        formRef.current?.reset();
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await deleteAnnouncement(id);
    if (res?.error) {
      toast.error(res.error);
    } else {
      toast.success("Announcement deleted.");
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      {canPost && (
        <form
          ref={formRef}
          onSubmit={handleCreate}
          className="panel p-6 space-y-4"
        >
          <h2 className="text-lg font-medium text-chalk">Post Global Update</h2>

          <fieldset
            disabled={loading}
            className="space-y-4 disabled:opacity-60"
          >
            <div className="space-y-1.5">
              <label className="readout block">Title</label>
              <input
                name="title"
                required
                placeholder="e.g., Sprint 4 Freeze Tomorrow 6 PM"
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              />
            </div>

            <div className="space-y-1.5">
              <label className="readout block">Message</label>
              <textarea
                name="body"
                rows={3}
                required
                placeholder="Share details, deadlines, or action items..."
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              />
            </div>

            <div className="space-y-2">
              <label className="readout block">
                Target Teams / Roles <span className="text-alert">*</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {TAG_OPTIONS.map((tag) => (
                  <label
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-raised border border-line text-xs text-chalk cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      name="tags"
                      value={tag}
                      defaultChecked={tag === "all"}
                      className="accent-[#c8f04a]"
                    />
                    {tag}
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-mute cursor-pointer">
                <input
                  type="checkbox"
                  name="is_pinned"
                  className="accent-[#c8f04a]"
                />
                Pin to top
              </label>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-volt text-ink font-medium text-sm hover:opacity-90 transition cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Posting...
                  </>
                ) : (
                  "Publish Update"
                )}
              </button>
            </div>
          </fieldset>
        </form>
      )}

      {/* Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {TAG_OPTIONS.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => setFilter(tag)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono uppercase tracking-wider transition cursor-pointer ${
              filter === tag
                ? "bg-volt text-ink font-medium"
                : "bg-panel border border-line text-mute hover:text-chalk"
            }`}
          >
            {tag}
          </button>
        ))}
      </div>

      {/* Feed */}
      <div className="space-y-4">
        {!visible.length ? (
          <div className="panel p-6">
            <p className="text-sm text-mute">
              No announcements for this tag yet.
            </p>
          </div>
        ) : (
          visible.map((a) => (
            <div key={a.id} className="panel p-5 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {a.is_pinned && (
                      <Pin className="w-3.5 h-3.5 text-volt-ink" />
                    )}
                    <h3 className="text-base font-semibold text-chalk">
                      {a.title}
                    </h3>
                  </div>
                  <p className="text-xs text-mute">
                    {a.author?.full_name ?? "Team"} •{" "}
                    {formatDateTime(a.created_at)}
                  </p>
                </div>

                {canPost && (
                  <button
                    type="button"
                    onClick={() => handleDelete(a.id)}
                    className="p-1.5 rounded hover:bg-raised text-mute hover:text-alert transition cursor-pointer"
                    title="Delete announcement"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <p className="text-sm text-chalk/90 whitespace-pre-wrap">
                {a.body}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {a.target_tags.map((tag) => (
                  <span
                    key={tag}
                    className="readout px-2 py-0.5 rounded bg-volt-wash text-volt-ink"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}