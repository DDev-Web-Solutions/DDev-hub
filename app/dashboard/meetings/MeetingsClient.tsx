"use client";

import { useState, useRef } from "react";
import { Video, FileText, Trash2 } from "lucide-react";
import { createMeeting, deleteMeeting } from "./actions";

type Meeting = {
  id: string;
  title: string;
  meet_url: string | null;
  notes_url: string | null;
  scheduled_at: string;
};

export default function MeetingsClient({
  meetings,
  canManage,
}: {
  meetings: Meeting[];
  canManage: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleCreate = async (formData: FormData) => {
    setLoading(true);
    setError("");
    const res = await createMeeting(formData);
    setLoading(false);

    if (res?.error) {
      setError(res.error);
    } else {
      formRef.current?.reset();
    }
  };

  const handleDelete = async (id: string) => {
    setError("");
    const res = await deleteMeeting(id);
    if (res?.error) setError(res.error);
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

          {error && <p className="text-xs text-alert">{error}</p>}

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
                <div className="space-y-1">
                  <p className="text-sm font-medium text-chalk">{m.title}</p>
                  <p className="text-xs text-mute font-mono">
                    {new Date(m.scheduled_at).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>

                <div className="flex items-center gap-3">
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