"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Check, Loader2, X, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

export type AvailabilityStatus = "available" | "working" | "busy_pa" | "leave";

const STATUS_OPTIONS: {
  value: AvailabilityStatus;
  label: string;
  dotClass: string;
  description: string;
}[] = [
  {
    value: "available",
    label: "Available",
    dotClass: "bg-volt",
    description: "Free and not actively working on any task.",
  },
  {
    value: "working",
    label: "Working",
    dotClass: "bg-sky-400",
    description:
      "Actively working on a task (auto-set when a task moves to In Progress).",
  },
  {
    value: "busy_pa",
    label: "Busy (P/A)",
    dotClass: "bg-amber-400",
    description: "Doing personal or academic work.",
  },
  {
    value: "leave",
    label: "Leave",
    dotClass: "bg-alert",
    description: "On planned leave.",
  },
];

function normalizeStatus(value: string | null): AvailabilityStatus {
  if (value === "working" || value === "busy_pa" || value === "leave") {
    return value;
  }
  return "available";
}

export default function AvailabilityCard({
  memberId,
  initialStatus,
  initialReturnDate = null,
}: {
  memberId: string;
  initialStatus: string | null;
  initialReturnDate?: string | null;
}) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [savedStatus, setSavedStatus] = useState<AvailabilityStatus>(
    normalizeStatus(initialStatus)
  );
  const [savedReturnDate, setSavedReturnDate] = useState<string>(
    initialReturnDate ?? ""
  );

  // Draft values inside the popup
  const [selected, setSelected] = useState<AvailabilityStatus>(
    normalizeStatus(initialStatus)
  );
  const [returnDate, setReturnDate] = useState<string>(initialReturnDate ?? "");
  const [saving, setSaving] = useState(false);

  const current =
    STATUS_OPTIONS.find((s) => s.value === savedStatus) ?? STATUS_OPTIONS[0];

  // Close popup on outside click or Escape key
  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleToggle = () => {
    if (!open) {
      // Sync draft with currently saved state when opening
      setSelected(savedStatus);
      setReturnDate(savedReturnDate);
    }
    setOpen((prev) => !prev);
  };

  const handleSave = async () => {
    if (selected === "leave" && !returnDate) {
      toast.error("Please select a return date for Leave.");
      return;
    }

    setSaving(true);
    const nextReturnDate = selected === "leave" ? returnDate : null;

    const supabase = createClient();
    const { error } = await supabase
      .from("team_members")
      .update({
        availability_status: selected,
        leave_return_date: nextReturnDate,
      })
      .eq("id", memberId);

    setSaving(false);

    if (error) {
      toast.error(error.message || "Could not update availability.");
      return;
    }

    setSavedStatus(selected);
    setSavedReturnDate(nextReturnDate ?? "");
    setOpen(false);

    const nextLabel =
      STATUS_OPTIONS.find((s) => s.value === selected)?.label ?? selected;
    toast.success(
      selected === "leave" && nextReturnDate
        ? `Status set to Leave (until ${nextReturnDate}).`
        : `Status set to ${nextLabel}.`
    );
    router.refresh();
  };

  return (
    <div ref={containerRef} className="relative inline-block">
      {/* Trigger Pill */}
      <button
        type="button"
        onClick={handleToggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-raised border border-line hover:border-volt transition cursor-pointer"
      >
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${current.dotClass}`}
          aria-hidden="true"
        />
        <span className="text-[10px] uppercase tracking-wider text-mute hidden sm:inline">
          Status
        </span>
        <span className="text-sm font-medium text-chalk">{current.label}</span>
        {savedStatus === "leave" && savedReturnDate && (
          <span className="text-[11px] text-mute hidden md:inline">
            (till {savedReturnDate})
          </span>
        )}
        <ChevronDown
          className={`w-3.5 h-3.5 text-mute transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Popup Card (centered modal on mobile, left-anchored dropdown on sm+) */}
      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/60 sm:hidden"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />

          <div
            role="dialog"
            aria-label="Update Availability Status"
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-50 sm:absolute sm:inset-auto sm:top-full sm:left-0 sm:right-auto sm:translate-y-0 sm:mt-2 w-auto sm:w-80 max-w-sm mx-auto sm:mx-0 max-h-[85vh] overflow-y-auto rounded-xl border border-line bg-ink shadow-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-chalk">
                  Update Availability
                </h3>
                <p className="text-[11px] text-mute">
                  Let the team know your current status.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close popup"
                className="p-1 rounded text-mute hover:text-chalk transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {STATUS_OPTIONS.map((opt) => {
                const isActive = selected === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSelected(opt.value)}
                    className={`w-full text-left p-2.5 rounded-lg border transition cursor-pointer flex items-start gap-2.5 ${
                      isActive
                        ? "bg-raised border-volt"
                        : "bg-raised/40 border-line hover:border-line/80 hover:bg-raised/70"
                    }`}
                  >
                    <span
                      className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${opt.dotClass}`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-chalk">
                          {opt.label}
                        </span>
                        {isActive && (
                          <Check className="w-3.5 h-3.5 text-volt shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-mute leading-snug mt-0.5">
                        {opt.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Return Date field shown only when Leave is selected */}
            {selected === "leave" && (
              <div className="pt-2 border-t border-line space-y-1.5">
                <label className="readout flex items-center gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5 text-volt" />
                  Return Date
                </label>
                <input
                  type="date"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
                />
              </div>
            )}

            <div className="pt-1 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={saving}
                className="px-3 py-1.5 rounded-lg border border-line text-xs font-medium text-mute hover:text-chalk transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || (selected === "leave" && !returnDate)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-volt text-ink text-xs font-medium hover:opacity-90 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Status"
                )}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}