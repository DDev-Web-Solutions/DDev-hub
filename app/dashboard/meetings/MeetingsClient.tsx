"use client";

import { useState, useRef } from "react";
import { Video, FileText, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createMeeting, deleteMeeting } from "./actions";
import { DEPARTMENT_TAGS } from "@/lib/orgStructure";

type Meeting = {
  id: string;
  title: string;
  meet_url: string | null;
  notes_url: string | null;
  scheduled_at: string;
  target_tags?: string[] | null;
};

export default function MeetingsClient({
  meetings,
  canManage,
}: {
  meetings: Meeting[];
  canManage: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [loading, setLoading] = useState(false);

  const handleCreate = async (formData: FormData) => {
    setLoading(true);
    const res = await createMeeting(formData);
    setLoading(false);

    if (res?.error) {
      toast.error(res.error);
    } else {
      toast.success("Meeting scheduled & team notified.");
      formRef.current?.reset();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await deleteMeeting(id);
    if (res?.error) {
      toast.error(res.error);
    } else {
      toast.success("Meeting deleted.");
    }
  };

  return (
    <div className="space-y-6">
      {canManage && (
        <form ref={formRef} action={handleCreate} className="panel p-6 space-y-4">
          <h2 className="text-lg font-medium text-chalk">Schedule Meeting</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="readout block">Title</label>
              <input
                name="title"
                required
                placeholder="e.g., Weekly APTA Sync"
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              />
            </div>

            <div className="space-y-1.5">
              <label className="readout block">Date & Time</label>
              <input
                name="scheduled_at"
                type="datetime-local"
                required
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              />
            </div>

            <div className="space-y-1.5">
              <label className="readout block">Google Meet Link (optional)</label>
              <input
                name="meet_url"
                type="url"
                placeholder="https://meet.google.com/..."
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              />
            </div>

            <div className="space-y-1.5">
              <label className="readout block">Notes / Doc Link (optional)</label>
              <input
                name="notes_url"
                type="url"
                placeholder="https://docs.google.com/..."
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              />
            </div>
          </div>

          {/* Department Tagging for Resend Email Segregation */}
          <div className="space-y-2">
            <label className="readout block">Notify Departments / Teams</label>
            <div className="flex flex-wrap gap-2">
              {DEPARTMENT_TAGS.map((tag) => (
                <label
                  key={tag}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-raised border border-line text-xs text-chalk cursor-pointer hover:border-volt transition"
                >
                  <input
                    type="checkbox"
                    name="tags"
                    value={tag}
                    defaultChecked={tag === "all"}
                    className="w-3.5 h-3.5 accent-[#c8f04a]"
                  />
                  <span className={tag === "all" ? "uppercase" : ""}>{tag}</span>
                </label>
              ))}
            </div>
            <p className="text-[11px] text-mute">
              Only active members in the checked departments will receive the meeting email.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-volt text-ink font-medium text-sm hover:opacity-90 transition cursor-pointer disabled:opacity-50"
          >
            {loading ? "Saving..." : "Add Meeting"}
          </button>
        </form>
      )}

      <div className="panel overflow-hidden">
        {!meetings.length ? (
          <p className="text-sm text-mute p-6">No meetings scheduled yet.</p>
        ) : (
          <div className="divide-y divide-line">
            {meetings.map((m) => (
              <div
                key={m.id}
                className="p-4 md:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-raised/40 transition"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-chalk">{m.title}</p>
                    {(m.target_tags?.length ? m.target_tags : ["all"]).map((t) => (
                      <span
                        key={t}
                        className="readout px-2 py-0.5 rounded bg-raised text-chalk/80 text-[10px]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-mute font-mono">
                    {new Date(m.scheduled_at).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {m.meet_url && (
                    <a
                      href={m.meet_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-volt-wash text-volt-ink text-xs font-medium hover:opacity-90 transition"
                    >
                      <Video className="w-3.5 h-3.5" />
                      Join
                    </a>
                  )}
                  {m.notes_url && (
                    <a
                      href={m.notes_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-raised border border-line text-chalk text-xs hover:border-volt transition"
                    >
                      <FileText className="w-3.5 h-3.5 text-volt-ink" />
                      Notes
                    </a>
                  )}
                  {canManage && (
                    <button
                      onClick={() => handleDelete(m.id)}
                      className="p-1.5 rounded hover:bg-raised text-mute hover:text-alert transition cursor-pointer"
                      title="Delete meeting"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}