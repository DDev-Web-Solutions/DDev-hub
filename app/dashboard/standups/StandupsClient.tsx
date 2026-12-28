"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { submitStandup } from "./actions";

type Standup = {
  id: string;
  standup_date: string;
  yesterday: string;
  today: string;
  blockers: string | null;
  created_at: string;
  member?: { full_name: string; department: string; role: string } | null;
};

export default function StandupsClient({
  standups,
  myTodayStandup,
}: {
  standups: Standup[];
  myTodayStandup: Standup | null;
}) {
  const [status, setStatus] = useState<{ error?: string; ok?: string }>({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (formData: FormData) => {
    setLoading(true);
    setStatus({});
    const res = await submitStandup(formData);
    setLoading(false);

    if (res?.error) {
      setStatus({ error: res.error });
    } else {
      setStatus({ ok: "Daily check-in saved!" });
    }
  };

  return (
    <div className="space-y-6">
      <form action={handleSubmit} className="panel p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium text-chalk">
            Today&apos;s Check-in
          </h2>
          <span className="readout">
            {new Date().toLocaleDateString("en-IN", { dateStyle: "medium" })}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="readout block">Yesterday (What I shipped)</label>
            <textarea
              name="yesterday"
              rows={2}
              required
              defaultValue={myTodayStandup?.yesterday ?? ""}
              placeholder="e.g., Finished onboarding gate and PR review..."
              className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
            />
          </div>

          <div className="space-y-1.5">
            <label className="readout block">Today (Focus)</label>
            <textarea
              name="today"
              rows={2}
              required
              defaultValue={myTodayStandup?.today ?? ""}
              placeholder="e.g., Wiring up AI Scorecard API..."
              className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="readout block">Blockers (optional)</label>
          <input
            name="blockers"
            defaultValue={myTodayStandup?.blockers ?? ""}
            placeholder="Leave empty if clear, or describe what is slowing you down..."
            className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
          />
        </div>

        {status.error && <p className="text-xs text-alert">{status.error}</p>}
        {status.ok && <p className="text-xs text-volt-ink">{status.ok}</p>}

        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 rounded-lg bg-volt text-ink font-medium text-sm hover:opacity-90 transition cursor-pointer disabled:opacity-50"
        >
          {loading
            ? "Saving..."
            : myTodayStandup
            ? "Update Check-in"
            : "Post Check-in"}
        </button>
      </form>

      {/* Team Feed */}
      <div className="space-y-4">
        <h3 className="readout">Team Updates</h3>
        {!standups.length ? (
          <div className="panel p-6">
            <p className="text-sm text-mute">No standups posted yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {standups.map((s) => (
              <div key={s.id} className="panel p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-chalk">
                      {s.member?.full_name ?? "Team Member"}
                    </p>
                    <p className="text-xs text-mute">
                      {s.member?.department} • {s.standup_date}
                    </p>
                  </div>
                  {s.blockers && (
                    <span className="inline-flex items-center gap-1 readout px-2 py-0.5 rounded bg-alert/15 text-alert">
                      <AlertTriangle className="w-3 h-3" />
                      Blocked
                    </span>
                  )}
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-mute uppercase font-mono">Yesterday: </span>
                    <span className="text-chalk">{s.yesterday}</span>
                  </div>
                  <div>
                    <span className="text-mute uppercase font-mono">Today: </span>
                    <span className="text-chalk">{s.today}</span>
                  </div>
                  {s.blockers && (
                    <div className="p-2 rounded bg-alert/10 border border-alert/20 text-alert">
                      <span className="font-mono uppercase font-medium">Blocker: </span>
                      {s.blockers}
                    </div>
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