import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { KpiCard } from "@/components/KpiCard";
import AvailabilityCard from "@/components/AvailabilityCard";
import WeeklyDigestCard from "@/components/WeeklyDigestCard";
import TeamUtilizationTable from "@/components/TeamUtilizationTable";
import ActivityFeed, { type ActivityItem } from "@/components/ActivityFeed";
import { Mail, Calendar, ArrowUpRight } from "lucide-react";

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

type TaskNoteActivityRow = {
  id: string;
  task_id: string;
  note_type: string;
  body: string;
  created_at: string;
  author_id: string | null;
};

type AnnouncementActivityRow = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  created_by: string | null;
};

type StandupActivityRow = {
  id: string;
  member_id: string;
  today: string;
  created_at: string;
};

function isOverdue(task: TaskRow, todayStr: string) {
  return Boolean(
    task.due_date && task.status !== "done" && task.due_date < todayStr
  );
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

function makeTrend(
  current: number,
  previous: number,
  unit: "%" | "" = "",
  positiveWhenUp = true,
  periodLabel = "last 7 days"
) {
  const diff = current - previous;
  if (diff === 0) {
    return {
      direction: "flat" as const,
      label: `0${unit}`,
      tooltip: `No change compared to ${periodLabel} (${previous}${unit})`,
      positiveWhenUp,
    };
  }
  const direction = diff > 0 ? ("up" as const) : ("down" as const);
  const abs = Math.abs(diff);
  const sign = diff > 0 ? "+" : "-";
  return {
    direction,
    label: `${sign}${abs}${unit}`,
    tooltip: `${
      diff > 0 ? "Up" : "Down"
    } ${abs}${unit} from ${previous}${unit} in the ${periodLabel}`,
    positiveWhenUp,
  };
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

  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
  const sevenDaysAgoIso = sevenDaysAgo.toISOString();
  const fourteenDaysAgoIso = fourteenDaysAgo.toISOString();

  const rangeLabel = `${sevenDaysAgo.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    timeZone: "Asia/Kolkata",
  })} – ${now.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  })}`;

  const [
    { data: membersData, error: membersError },
    { data: tasksData, error: tasksError },
    { data: nextMeetings, error: meetingsError },
    { count: meetingsLast7d, error: meetingsCountError },
    { count: meetingsPrev7d, error: meetingsPrevCountError },
    { data: standupsData, error: standupsError },
    { data: recentNotesData, error: recentNotesError },
    { data: recentAnnouncementsData, error: recentAnnouncementsError },
    { data: recentStandupsData, error: recentStandupsError },
  ] = await Promise.all([
    supabase
      .from("team_members")
      .select(
        "id, full_name, email, role, team, availability_status, leave_return_date, is_active"
      )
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
      .gte("scheduled_at", now.toISOString())
      .order("scheduled_at", { ascending: true })
      .limit(1),
    supabase
      .from("meetings")
      .select("id", { count: "exact", head: true })
      .gte("scheduled_at", sevenDaysAgoIso)
      .lte("scheduled_at", now.toISOString()),
    supabase
      .from("meetings")
      .select("id", { count: "exact", head: true })
      .gte("scheduled_at", fourteenDaysAgoIso)
      .lt("scheduled_at", sevenDaysAgoIso),
    supabase
      .from("daily_standups")
      .select("id, member_id, created_at")
      .gte("created_at", `${STANDUP_START_DATE}T00:00:00+05:30`),
    supabase
      .from("task_notes")
      .select("id, task_id, note_type, body, created_at, author_id")
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("announcements")
      .select("id, title, body, created_at, created_by")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("daily_standups")
      .select("id, member_id, today, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  if (membersError)
    console.error("[Dashboard membersError]", membersError.message);
  if (tasksError) console.error("[Dashboard tasksError]", tasksError.message);
  if (meetingsError)
    console.error("[Dashboard meetingsError]", meetingsError.message);
  if (meetingsCountError)
    console.error("[Dashboard meetingsCountError]", meetingsCountError.message);
  if (meetingsPrevCountError)
    console.error(
      "[Dashboard meetingsPrevCountError]",
      meetingsPrevCountError.message
    );
  if (standupsError)
    console.error("[Dashboard standupsError]", standupsError.message);
  if (recentNotesError)
    console.error("[Dashboard recentNotesError]", recentNotesError.message);
  if (recentAnnouncementsError)
    console.error(
      "[Dashboard recentAnnouncementsError]",
      recentAnnouncementsError.message
    );
  if (recentStandupsError)
    console.error(
      "[Dashboard recentStandupsError]",
      recentStandupsError.message
    );

  const members = (membersData ?? []) as MemberRow[];
  const allTasks = (tasksData ?? []) as TaskRow[];
  const standups = (standupsData ?? []) as StandupRow[];
  const nextMeeting = nextMeetings?.[0] ?? null;

  // Lookup maps for building the unified activity feed
  const memberNameById = new Map(members.map((m) => [m.id, m.full_name]));
  const taskTitleById = new Map(allTasks.map((t) => [t.id, t.title]));

  const activityItems: ActivityItem[] = [
    ...((recentNotesData ?? []) as TaskNoteActivityRow[]).map((n) => ({
      id: `note-${n.id}`,
      source: "task_note" as const,
      title: taskTitleById.get(n.task_id) ?? "Task activity",
      body: n.body,
      actor: n.author_id
        ? memberNameById.get(n.author_id) ?? "Team member"
        : "GitHub / System",
      badge:
        n.note_type === "decline"
          ? "Declined"
          : n.note_type === "submission"
          ? "Review"
          : "Task Note",
      href: "/dashboard/tasks",
      createdAt: n.created_at,
    })),
    ...((recentAnnouncementsData ?? []) as AnnouncementActivityRow[]).map(
      (a) => ({
        id: `ann-${a.id}`,
        source: "announcement" as const,
        title: a.title,
        body: a.body,
        actor: a.created_by
          ? memberNameById.get(a.created_by) ?? "Leadership"
          : "Leadership",
        badge: "Announcement",
        href: "/dashboard/announcements",
        createdAt: a.created_at,
      })
    ),
    ...((recentStandupsData ?? []) as StandupActivityRow[]).map((s) => ({
      id: `standup-${s.id}`,
      source: "standup" as const,
      title: `${memberNameById.get(s.member_id) ?? "Team member"} checked in`,
      body: s.today,
      actor: memberNameById.get(s.member_id) ?? "Team member",
      badge: "Standup",
      href: "/dashboard/standups",
      createdAt: s.created_at,
    })),
  ]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 12);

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

  const todayStr = now.toISOString().slice(0, 10);
  const in7Days = new Date(now);
  in7Days.setDate(now.getDate() + 7);
  const in7DaysStr = in7Days.toISOString().slice(0, 10);

  // Scoped 14-day data for WeeklyDigestCard (last 7d vs prior 7d)
  const digestTasks = allTasks.filter(
    (t) =>
      t.status === "redo" ||
      (t.status === "done" &&
        Boolean(t.completed_at && t.completed_at >= fourteenDaysAgoIso))
  );
  const digestStandups = standups.filter(
    (s) => s.created_at >= fourteenDaysAgoIso
  );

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
    const mineDue7 = mine.filter((t) =>
      isDueWithinDays(t, todayStr, in7DaysStr)
    );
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
  const myDue7 = myTasks.filter((t) =>
    isDueWithinDays(t, todayStr, in7DaysStr)
  );
  const myReview = myTasks.filter((t) => t.status === "review").length;
  const myOnTimeRate = calcOnTimeRate(myTasks);
  const myFirstPassRate = calcFirstPassRate(myTasks);

  const myPrevWeekTasks = myTasks.filter(
    (t) => !t.completed_at || t.completed_at < sevenDaysAgoIso
  );
  const myPrevOnTimeRate = calcOnTimeRate(myPrevWeekTasks);
  const myPrevFirstPassRate = calcFirstPassRate(myPrevWeekTasks);

  const prevStartStr = sevenDaysAgoIso.slice(0, 10);
  const myPrevDue7 = myTasks.filter(
    (t) =>
      t.due_date &&
      t.due_date >= fourteenDaysAgoIso.slice(0, 10) &&
      t.due_date < prevStartStr &&
      (t.status !== "done" ||
        (t.completed_at && t.completed_at >= sevenDaysAgoIso))
  ).length;

  const displayedTasks = (isFounder ? allTasks : myTasks).slice(0, 5);

  const prevWeekTasks = allTasks.filter(
    (t) => !t.completed_at || t.completed_at < sevenDaysAgoIso
  );
  const prevDoneCount = prevWeekTasks.filter(
    (t) =>
      t.status === "done" &&
      t.completed_at &&
      t.completed_at < sevenDaysAgoIso
  ).length;
  const prevTotalCount = Math.max(1, prevWeekTasks.length);
  const prevCompletionRate = Math.round((prevDoneCount / prevTotalCount) * 100);

  const prevOverdueCount = allTasks.filter(
    (t) =>
      t.due_date &&
      t.due_date < sevenDaysAgoIso.slice(0, 10) &&
      (t.status !== "done" ||
        (t.completed_at && t.completed_at >= sevenDaysAgoIso))
  ).length;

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
            trend={makeTrend(
              completionRate,
              prevCompletionRate,
              "%",
              true,
              "previous 7 days"
            )}
          />
          <KpiCard
            label="Review Queue"
            value={reviewQueue}
            subtext="Waiting for sign-off"
            description="Number of team tasks currently in Review status awaiting founder/lead approval."
            whereLabel="Tasks"
            whereHref="/dashboard/tasks"
            trend={makeTrend(reviewQueue, reviewQueue, "", false, "last week")}
          />
          <KpiCard
            label="Overdue (Team)"
            value={overdueOrg}
            valueClassName={overdueOrg > 0 ? "text-alert" : "text-chalk"}
            subtext={overdueOrg > 0 ? "Needs attention" : "All on schedule"}
            description="Open team tasks whose due date has passed without being marked Done."
            whereLabel="Tasks"
            whereHref="/dashboard/tasks"
            trend={makeTrend(
              overdueOrg,
              prevOverdueCount,
              "",
              false,
              "last 7 days"
            )}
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
            trend={makeTrend(
              myOpen.length,
              myOpen.length,
              "",
              false,
              "last week"
            )}
          />
          <KpiCard
            label="Due This Week"
            value={myDue7.length}
            valueClassName="text-volt-ink"
            subtext="Next 7 days"
            description="Open tasks assigned to you with a due date within the next 7 days."
            whereLabel="Tasks"
            whereHref="/dashboard/tasks"
            trend={makeTrend(
              myDue7.length,
              myPrevDue7,
              "",
              false,
              "previous 7 days"
            )}
          />
          <KpiCard
            label="On-Time Rate"
            value={myOnTimeRate === null ? "—" : `${myOnTimeRate}%`}
            subtext="Completed by due date"
            description="Percentage of your completed tasks with due dates that were finished on or before their due date."
            whereLabel="Tasks"
            whereHref="/dashboard/tasks"
            trend={
              myOnTimeRate !== null
                ? makeTrend(
                    myOnTimeRate,
                    myPrevOnTimeRate ?? 0,
                    "%",
                    true,
                    "previous 7 days"
                  )
                : undefined
            }
          />
          <KpiCard
            label="First-Pass Quality"
            value={myFirstPassRate === null ? "—" : `${myFirstPassRate}%`}
            valueClassName="text-volt-ink"
            subtext="Done without redo"
            description="Percentage of your completed tasks that reached Done with zero Redo revisions (redo_count = 0)."
            whereLabel="Tasks"
            whereHref="/dashboard/tasks"
            trend={
              myFirstPassRate !== null
                ? makeTrend(
                    myFirstPassRate,
                    myPrevFirstPassRate ?? 0,
                    "%",
                    true,
                    "previous 7 days"
                  )
                : undefined
            }
          />
        </div>
      )}

      {/* Weekly Sprint Digest */}
      <WeeklyDigestCard
        tasks={digestTasks}
        standups={digestStandups}
        members={members}
        meetingsLast7d={meetingsLast7d ?? 0}
        meetingsPrev7d={meetingsPrev7d ?? 0}
        sevenDaysAgoIso={sevenDaysAgoIso}
        fourteenDaysAgoIso={fourteenDaysAgoIso}
        rangeLabel={rangeLabel}
      />

      {/* Founders-only Team Utilization Table (paginated, 5 per page) */}
      {isFounder && (
        <TeamUtilizationTable
          memberStats={memberStats}
          standupStartDate={STANDUP_START_DATE}
        />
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
                      timeZone: "Asia/Kolkata",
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

      {/* Unified Recent Activity Feed with Unread Indicator */}
      <ActivityFeed items={activityItems} />
    </div>
  );
}