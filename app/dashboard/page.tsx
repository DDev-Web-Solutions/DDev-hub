import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { KpiCard } from "@/components/KpiCard";
import AvailabilityCard from "@/components/AvailabilityCard";
import { Mail, Calendar, ArrowUpRight, AlertTriangle, Info } from "lucide-react";

// 👉 CHANGE THIS DATE (YYYY-MM-DD) to set where standup counts start from
const STANDUP_START_DATE = "2026-12-29";

type TaskRow = {
  id: string;
  title: string;
  project: string;
  status: string;
  priority: string;
  due_date: string | null;
  assignee_id: string | null;
  completed_at: string | null;
  redo_count: number | null;
};

type MemberRow = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  team: string | null;
  availability_status: string | null;
  leave_return_date: string | null;
  is_active: boolean;
};

type StandupRow = {
  id: string;
  member_id: string;
  created_at: string;
};

function ColumnHeaderInfo({
  label,
  description,
  align = "left",
}: {
  label: string;
  description: string;
  align?: "left" | "right";
}) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      <span>{label}</span>
      <span className="relative group inline-flex items-center">
        <button
          type="button"
          aria-label={`About ${label}`}
          className="text-mute hover:text-volt focus:text-volt focus:outline-none transition"
        >
          <Info className="w-3 h-3" />
        </button>
        <span
          role="tooltip"
          className={`pointer-events-none opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-150 absolute top-full mt-2 w-56 z-30 rounded-lg border border-line bg-ink/95 backdrop-blur p-2.5 shadow-xl text-[11px] font-normal normal-case tracking-normal text-chalk leading-relaxed text-left whitespace-normal ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {description}
        </span>
      </span>
    </span>
  );
}

function isOverdue(task: TaskRow, todayStr: string) {
  return Boolean(task.due_date && task.status !== "done" && task.due_date < todayStr);
}

function isDueWithinDays(task: TaskRow, todayStr: string, maxStr: string) {
  return Boolean(
    task.due_date &&
      task.status !== "done" &&
      task.due_date >= todayStr &&
      task.due_date <= maxStr
  );
}

function calcOnTimeRate(tasks: TaskRow[]) {
  const doneWithDue = tasks.filter((t) => t.status === "done" && t.due_date);
  if (!doneWithDue.length) return null;
  const onTime = doneWithDue.filter((t) => {
    if (!t.completed_at) return true;
    return t.completed_at.slice(0, 10) <= (t.due_date as string);
  });
  return Math.round((onTime.length / doneWithDue.length) * 100);
}

function calcFirstPassRate(tasks: TaskRow[]) {
  const done = tasks.filter((t) => t.status === "done");
  if (!done.length) return null;
  const clean = done.filter((t) => (t.redo_count ?? 0) === 0);
  return Math.round((clean.length / done.length) * 100);
}

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const gmailComposeUrl = user?.email
    ? `https://mail.google.com/mail/?view=cm&fs=1&authuser=${encodeURIComponent(
        user.email
      )}`
    : "https://mail.google.com/mail/?view=cm&fs=1";

  const [
    { data: membersData, error: membersError },
    { data: tasksData, error: tasksError },
    { data: nextMeetings, error: meetingsError },
    { data: standupsData, error: standupsError },
  ] = await Promise.all([
    supabase
      .from("team_members")
      .select("id, full_name, email, role, team, availability_status, leave_return_date, is_active")
      .eq("is_active", true),
    supabase
      .from("tasks")
      .select(
        "id, title, project, status, priority, due_date, assignee_id, completed_at, redo_count"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("meetings")
      .select("id, title, scheduled_at, meet_url")
      .gte("scheduled_at", new Date().toISOString())
      .order("scheduled_at", { ascending: true })
      .limit(1),
    supabase
      .from("daily_standups")
      .select("id, member_id, created_at")
      .gte("created_at", `${STANDUP_START_DATE}T00:00:00+05:30`),
  ]);

  if (membersError) console.error("[Dashboard membersError]", membersError.message);
  if (tasksError) console.error("[Dashboard tasksError]", tasksError.message);
  if (meetingsError) console.error("[Dashboard meetingsError]", meetingsError.message);
  if (standupsError) console.error("[Dashboard standupsError]", standupsError.message);

  const members = (membersData ?? []) as MemberRow[];
  const allTasks = (tasksData ?? []) as TaskRow[];
  const standups = (standupsData ?? []) as StandupRow[];
  const nextMeeting = nextMeetings?.[0] ?? null;

  const currentMember =
    members.find(
      (m) =>
        m.id === user?.id ||
        m.email?.toLowerCase() === user?.email?.toLowerCase()
    ) ?? null;

  const isFounder = Boolean(
    currentMember &&
      ["owner", "co_founder", "founder"].includes(
        currentMember.role?.toLowerCase()
      )
  );

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const in7Days = new Date(now);
  in7Days.setDate(now.getDate() + 7);
  const in7DaysStr = in7Days.toISOString().slice(0, 10);

  // Org-wide stats (Founders)
  const totalTasks = allTasks.length;
  const openTasks = allTasks.filter((t) => t.status !== "done");
  const doneTasks = allTasks.filter((t) => t.status === "done");
  const reviewQueue = allTasks.filter((t) => t.status === "review").length;
  const overdueOrg = allTasks.filter((t) => isOverdue(t, todayStr)).length;
  const completionRate =
    totalTasks > 0 ? Math.round((doneTasks.length / totalTasks) * 100) : 0;

  // Per-member utilization table (Founders)
  const memberStats = members.map((m) => {
    const mine = allTasks.filter((t) => t.assignee_id === m.id);
    const mineOpen = mine.filter((t) => t.status !== "done");
    const mineDue7 = mine.filter((t) => isDueWithinDays(t, todayStr, in7DaysStr));
    const mineOverdue = mine.filter((t) => isOverdue(t, todayStr));
    const mineReviewRedo = mine.filter((t) =>
      ["review", "redo"].includes(t.status)
    );
    const mineDone = mine.filter((t) => t.status === "done");
    const onTime = calcOnTimeRate(mine);

    const uniqueStandupDays = new Set(
      standups
        .filter((s) => s.member_id === m.id)
        .map((s) =>
          new Date(s.created_at).toLocaleDateString("en-CA", {
            timeZone: "Asia/Kolkata",
          })
        )
    ).size;

    return {
      member: m,
      open: mineOpen.length,
      due7: mineDue7.length,
      overdue: mineOverdue.length,
      reviewRedo: mineReviewRedo.length,
      done: mineDone.length,
      onTime,
      standups: uniqueStandupDays,
    };
  });

  // Personal stats (Non-Founder Members)
  const myTasks = currentMember
    ? allTasks.filter((t) => t.assignee_id === currentMember.id)
    : [];
  const myOpen = myTasks.filter((t) => t.status !== "done");
  const myDue7 = myTasks.filter((t) => isDueWithinDays(t, todayStr, in7DaysStr));
  const myReview = myTasks.filter((t) => t.status === "review").length;
  const myOnTimeRate = calcOnTimeRate(myTasks);
  const myFirstPassRate = calcFirstPassRate(myTasks);

  const displayedTasks = (isFounder ? allTasks : myTasks).slice(0, 5);

  return (
    <div className="w-full space-y-6">
      {/* Header Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="readout px-2.5 py-1 rounded bg-volt-wash text-volt-ink">
            {isFounder ? "Founders View" : "Member View"}
          </span>
          {!isFounder && currentMember && (
            <span className="text-xs text-mute">
              Personal utilization & delivery metrics
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {currentMember && (
            <AvailabilityCard
              memberId={currentMember.id}
              initialStatus={currentMember.availability_status}
              initialReturnDate={currentMember.leave_return_date}
            />
          )}

          <Link
            href="/dashboard/tasks"
            className="px-4 py-2 rounded-lg bg-raised border border-line text-chalk text-sm font-medium hover:border-volt transition"
          >
            View Tasks
          </Link>

          <a
            href={gmailComposeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-volt text-ink text-sm font-medium hover:opacity-90 transition"
          >
            <Mail className="w-4 h-4" />
            Compose Mail
          </a>
        </div>
      </div>

      {/* KPI Row: Founders vs Non-Founders */}
      {isFounder ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Team Completion"
            value={`${completionRate}%`}
            valueClassName="text-volt-ink"
            subtext={`${doneTasks.length} of ${totalTasks} tasks done`}
            description="Percentage of all team tasks currently marked as Done (done ÷ total tasks)."
            whereLabel="Tasks"
            whereHref="/dashboard/tasks"
          />
          <KpiCard
            label="Review Queue"
            value={reviewQueue}
            subtext="Waiting for sign-off"
            description="Number of team tasks currently in Review status awaiting founder/lead approval."
            whereLabel="Tasks"
            whereHref="/dashboard/tasks"
          />
          <KpiCard
            label="Overdue (Team)"
            value={overdueOrg}
            valueClassName={overdueOrg > 0 ? "text-alert" : "text-chalk"}
            subtext={overdueOrg > 0 ? "Needs attention" : "All on schedule"}
            description="Open team tasks whose due date has passed without being marked Done."
            whereLabel="Tasks"
            whereHref="/dashboard/tasks"
          />
          <KpiCard
            label="Open / Members"
            value={
              <>
                {openTasks.length}{" "}
                <span className="text-base font-normal text-mute">
                  / {members.length}
                </span>
              </>
            }
            subtext={`Avg ${
              members.length
                ? (openTasks.length / members.length).toFixed(1)
                : "0"
            } open per member`}
            description="Total open (non-done) tasks compared against active team members to show overall workload balance."
            whereLabel="Team & Audit"
            whereHref="/dashboard/members"
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="My Active Tasks"
            value={myOpen.length}
            subtext={`${myReview} waiting in review`}
            description="All tasks currently assigned to you that are not yet marked as Done."
            whereLabel="Tasks"
            whereHref="/dashboard/tasks"
          />
          <KpiCard
            label="Due This Week"
            value={myDue7.length}
            valueClassName="text-volt-ink"
            subtext="Next 7 days"
            description="Open tasks assigned to you with a due date within the next 7 days."
            whereLabel="Tasks"
            whereHref="/dashboard/tasks"
          />
          <KpiCard
            label="On-Time Rate"
            value={myOnTimeRate === null ? "—" : `${myOnTimeRate}%`}
            subtext="Completed by due date"
            description="Percentage of your completed tasks with due dates that were finished on or before their due date."
            whereLabel="Tasks"
            whereHref="/dashboard/tasks"
          />
          <KpiCard
            label="First-Pass Quality"
            value={myFirstPassRate === null ? "—" : `${myFirstPassRate}%`}
            valueClassName="text-volt-ink"
            subtext="Done without redo"
            description="Percentage of your completed tasks that reached Done with zero Redo revisions (redo_count = 0)."
            whereLabel="Tasks"
            whereHref="/dashboard/tasks"
          />
        </div>
      )}

      {/* Founders-only Team Utilization Table */}
      {isFounder && (
        <div className="panel p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-medium text-chalk">
                Team Utilization & Performance
              </h2>
              <p className="text-[11px] text-mute">
                Standups counted since {STANDUP_START_DATE} (max 1 per day per member)
              </p>
            </div>
            <Link
              href="/dashboard/members"
              className="text-xs text-volt-ink hover:underline"
            >
              Manage team →
            </Link>
          </div>

          <div className="overflow-x-auto pb-2">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line text-[11px] uppercase tracking-wider text-mute">
                  <th className="pb-3 pr-4 font-medium">Member</th>
                  <th className="pb-3 px-3 font-medium">
                    <ColumnHeaderInfo
                      label="Open"
                      description="Active tasks assigned to this member that are not yet marked Done."
                    />
                  </th>
                  <th className="pb-3 px-3 font-medium">
                    <ColumnHeaderInfo
                      label="Due 7d"
                      description="Open tasks assigned to this member with a due date within the next 7 days."
                    />
                  </th>
                  <th className="pb-3 px-3 font-medium">
                    <ColumnHeaderInfo
                      label="Review / Redo"
                      description="Tasks currently in Review (awaiting sign-off) or Redo (sent back for changes)."
                    />
                  </th>
                  <th className="pb-3 px-3 font-medium">
                    <ColumnHeaderInfo
                      label="Overdue"
                      description="Open tasks whose due date has passed without being marked Done."
                      align="right"
                    />
                  </th>
                  <th className="pb-3 px-3 font-medium">
                    <ColumnHeaderInfo
                      label="Done"
                      description="Total tasks assigned to this member that have been marked Done."
                      align="right"
                    />
                  </th>
                  <th className="pb-3 px-3 font-medium">
                    <ColumnHeaderInfo
                      label="Standups"
                      description={`Unique days this member submitted a standup since ${STANDUP_START_DATE} (max 1 per day).`}
                      align="right"
                    />
                  </th>
                  <th className="pb-3 pl-3 font-medium text-right">
                    <ColumnHeaderInfo
                      label="On-Time"
                      description="Percentage of completed tasks (with due dates) finished on or before their due date."
                      align="right"
                    />
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {memberStats.map((row) => (
                  <tr key={row.member.id} className="hover:bg-raised/40">
                    <td className="py-3 pr-4">
                      <p className="font-medium text-chalk">
                        {row.member.full_name}
                      </p>
                      <p className="text-[11px] text-mute">
                        {row.member.team
                          ? row.member.team.replaceAll("_", " ")
                          : "Unassigned"}
                      </p>
                    </td>
                    <td className="py-3 px-3 tnum text-chalk">{row.open}</td>
                    <td className="py-3 px-3 tnum text-chalk">{row.due7}</td>
                    <td className="py-3 px-3 tnum text-chalk">
                      {row.reviewRedo}
                    </td>
                    <td className="py-3 px-3 tnum">
                      {row.overdue > 0 ? (
                        <span className="inline-flex items-center gap-1 text-alert font-medium">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {row.overdue}
                        </span>
                      ) : (
                        <span className="text-mute">0</span>
                      )}
                    </td>
                    <td className="py-3 px-3 tnum text-volt-ink">{row.done}</td>
                    <td className="py-3 px-3 tnum text-chalk">
                      {row.standups}
                    </td>
                    <td className="py-3 pl-3 tnum text-right text-chalk">
                      {row.onTime === null ? "—" : `${row.onTime}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bottom 2-Column Section: Recent Tasks (left) & Next Meeting (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Tasks */}
        <div className="panel p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium text-chalk">
              {isFounder ? "Recent Team Tasks" : "My Recent Tasks"}
            </h2>
            <Link
              href="/dashboard/tasks"
              className="text-xs text-volt-ink hover:underline"
            >
              See all →
            </Link>
          </div>

          {!displayedTasks.length ? (
            <p className="text-sm text-mute py-4">
              {isFounder
                ? "No tasks yet. Head to Tasks to create your first item."
                : "No tasks assigned to you yet."}
            </p>
          ) : (
            <div className="divide-y divide-line">
              {displayedTasks.map((task) => (
                <div
                  key={task.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-chalk truncate">
                      {task.title}
                    </p>
                    <p className="text-xs text-mute">
                      {task.project}{" "}
                      {task.due_date ? `• Due ${task.due_date}` : ""}
                    </p>
                  </div>
                  <span className="readout px-2.5 py-1 rounded bg-volt-wash text-volt-ink shrink-0">
                    {task.status.replace("_", " ")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Next Meeting */}
        <div className="panel p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium text-chalk">Next Meeting</h2>
            <Link
              href="/dashboard/meetings"
              className="text-xs text-volt-ink hover:underline"
            >
              All meetings →
            </Link>
          </div>

          {nextMeeting ? (
            <div className="flex-1 flex flex-col justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-lg bg-raised border border-line text-volt shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div className="space-y-1 min-w-0">
                  <p className="text-base font-medium text-chalk">
                    {nextMeeting.title}
                  </p>
                  <p className="text-xs text-mute">
                    {new Date(nextMeeting.scheduled_at).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>
              </div>

              {nextMeeting.meet_url ? (
                <a
                  href={nextMeeting.meet_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-volt text-ink text-sm font-medium hover:opacity-90 transition w-full sm:w-fit"
                >
                  Join Call
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              ) : (
                <Link
                  href="/dashboard/meetings"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-raised border border-line text-chalk text-sm font-medium hover:border-volt transition w-full sm:w-fit"
                >
                  View Details
                </Link>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-start justify-center gap-3 py-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-raised border border-line text-mute shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <p className="text-sm text-mute">
                  No upcoming meetings scheduled right now.
                </p>
              </div>
              {isFounder && (
                <Link
                  href="/dashboard/meetings"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-raised border border-line text-xs font-medium text-volt hover:border-volt transition"
                >
                  Schedule a meeting →
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}