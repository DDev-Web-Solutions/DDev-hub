"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { advanceTaskStatus, reviewTask } from "@/app/dashboard/tasks/actions";

const ROLE_RANK: Record<string, number> = {
  intern: 1,
  member: 2,
  lead: 3,
  co_founder: 4,
  owner: 5,
};

export function TaskControls({
  taskId,
  status,
  reviewComment,
  assigneeId,
  creatorId,
  creatorRole,
  currentUserId,
  currentUserRole,
}: {
  taskId: string;
  status: string;
  reviewComment?: string | null;
  assigneeId: string | null;
  creatorId: string | null;
  creatorRole: string | null;
  currentUserId: string;
  currentUserRole: string;
}) {
  const [busy, setBusy] = useState(false);
  const [showCommentBox, setShowCommentBox] = useState(false);
  const [comment, setComment] = useState("");
  const router = useRouter();

  const isAssignee = assigneeId === currentUserId;
  const isCreator = creatorId === currentUserId;
  const hasHigherRank =
    (ROLE_RANK[currentUserRole] ?? 0) > (ROLE_RANK[creatorRole ?? ""] ?? 0);
  const canReview = isCreator || hasHigherRank;

  async function handleAdvance(withComment?: string) {
    setBusy(true);
    const res = await advanceTaskStatus(taskId, withComment);
    setBusy(false);

    if (res?.error) {
      toast.error(res.error);
      return;
    }

    toast.success("Task status updated.");
    setShowCommentBox(false);
    setComment("");
    router.refresh();
  }

  async function handleReview(decision: "accept" | "decline") {
    setBusy(true);
    const res = await reviewTask(taskId, decision);
    setBusy(false);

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
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex items-center gap-2">
        {/* Assignee: todo -> in_progress, or redo -> in_progress */}
        {isAssignee && (status === "todo" || status === "redo") && (
          <button
            onClick={() => handleAdvance()}
            disabled={busy}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-volt text-void hover:opacity-90 transition disabled:opacity-50"
          >
            {busy
              ? "Saving..."
              : status === "redo"
              ? "Restart Task →"
              : "Move to In Progress →"}
          </button>
        )}

        {/* Assignee: in_progress -> review (opens comment box) */}
        {isAssignee && status === "in_progress" && !showCommentBox && (
          <button
            onClick={() => setShowCommentBox(true)}
            disabled={busy}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-volt text-void hover:opacity-90 transition disabled:opacity-50"
          >
            Submit for Review →
          </button>
        )}

        {/* Reviewer: Accept automatically marks task 'done' */}
        {status === "review" && canReview && (
          <>
            <button
              onClick={() => handleReview("accept")}
              disabled={busy}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-volt text-void hover:opacity-90 transition disabled:opacity-50"
            >
              Accept (Done)
            </button>
            <button
              onClick={() => handleReview("decline")}
              disabled={busy}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-red-500/60 text-red-400 hover:bg-red-500/10 transition disabled:opacity-50"
            >
              Decline (Redo)
            </button>
          </>
        )}

        {/* Read-only frozen status badge */}
        <span
          className={`px-2.5 py-1 rounded text-[11px] font-mono uppercase tracking-wider border ${
            status === "redo"
              ? "border-red-500 bg-red-500/15 text-red-400 font-semibold"
              : status === "done"
              ? "border-volt/50 bg-volt-wash text-volt-ink"
              : status === "review"
              ? "border-amber-400/50 bg-amber-400/10 text-amber-300"
              : "border-line bg-panel text-mute"
          }`}
        >
          {status.replace("_", " ")}
        </span>
      </div>

      {/* Inline comment input when submitting for review */}
      {isAssignee && status === "in_progress" && showCommentBox && (
        <div className="flex flex-col items-end gap-1.5 w-72">
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={2}
            placeholder="Add review note (what's done, PR/Doc link)..."
            className="w-full rounded-lg border border-line bg-ink px-3 py-2 text-xs text-chalk placeholder:text-mute focus:outline-none focus:border-volt"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCommentBox(false)}
              className="px-2.5 py-1 rounded text-[11px] text-mute hover:text-chalk transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleAdvance(comment)}
              disabled={busy}
              className="px-3 py-1 rounded-lg text-[11px] font-semibold bg-volt text-void hover:opacity-90 transition disabled:opacity-50"
            >
              {busy ? "Submitting..." : "Send for Review"}
            </button>
          </div>
        </div>
      )}

      {/* Show submitted comment for reviewers & context */}
      {reviewComment &&
        (status === "review" || status === "redo" || status === "done") && (
          <p className="text-[11px] text-mute max-w-xs text-right">
            <span className="text-chalk/80 font-medium">Note:</span>{" "}
            {reviewComment}
          </p>
        )}
    </div>
  );
}