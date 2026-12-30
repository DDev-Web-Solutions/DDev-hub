"use client";

import { useState, useMemo } from "react";
import {
  CheckCircle2,
  RotateCcw,
  MessageSquareText,
  Calendar,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";

type DigestTask = {
  id: string;
  status: string;
  completed_at: string | null;
  redo_count?: number | null;
  assignee_id: string | null;
};

type DigestStandup = {
  member_id: string;
  created_at: string;
};

type DigestMember = {
  id: string;
  team: string | null;
  is_active: boolean;
};

type DigestTrend = {
  direction: "up" | "down" | "flat";
  label: string;
  tooltip: string;
  positiveWhenUp?: boolean;
};

type WeeklyDigestCardProps = {
  tasks: DigestTask[];
  standups: DigestStandup[];
  members: DigestMember[];
  meetingsLast7d: number;
  meetingsPrev7d: number;
  sevenDaysAgoIso: string;
  fourteenDaysAgoIso: string;
  rangeLabel: string;
};

function makeTrend(
  current: number,
  previous: number,
  unit: "%" | "" = "",
  positiveWhenUp = true,
  periodLabel = "prior 7 days"
): DigestTrend {
  const diff = current - previous;
  if (diff === 0) {
    return {
      direction: "flat",
      label: `0${unit}`,
      tooltip: `No change vs ${periodLabel} (${previous}${unit})`,
      positiveWhenUp,
    };
  }
  const direction = diff > 0 ? "up" : "down";
  const abs = Math.abs(diff);
  const sign = diff > 0 ? "+" : "-";
  return {
    direction,
    label: `${sign}${abs}${unit}`,
    tooltip: `${diff > 0 ? "Up" : "Down"} ${abs}${unit} from ${previous}${unit} in ${periodLabel}`,
    positiveWhenUp,
  };
}

function TrendBadge({ trend }: { trend: DigestTrend }) {
  const isGood =
    trend.direction === "flat"
      ? null
      : trend.positiveWhenUp === false
      ? trend.direction === "down"
      : trend.direction === "up";

  const colorClass =
    isGood === null
      ? "text-mute bg-raised border-line"
      : isGood
      ? "text-volt-ink bg-volt-wash border-volt/30"
      : "text-alert bg-alert/10 border-alert/30";

  const Icon =
    trend.direction === "up"
      ? TrendingUp
      : trend.direction === "down"
      ? TrendingDown
      : Minus;

  return (
    <span className="relative group inline-flex items-center shrink-0">
      <button
        type="button"
        aria-label={trend.tooltip}
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[11px] font-mono leading-none transition cursor-default ${colorClass}`}
      >
        <Icon className="w-3 h-3" />
        <span>{trend.label}</span>
      </button>

      <span
        role="tooltip"
        className="pointer-events-none opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-150 absolute bottom-full right-0 mb-2 w-48 z-30 rounded-lg border border-line bg-ink/95 backdrop-blur p-2 shadow-xl text-[11px] font-normal text-chalk leading-snug text-left"
      >
        {trend.tooltip}
      </span>
    </span>
  );
}

export default function WeeklyDigestCard({
  tasks,
  standups,
  members,
  meetingsLast7d,
  meetingsPrev7d,
  sevenDaysAgoIso,
  fourteenDaysAgoIso,
  rangeLabel,
}: WeeklyDigestCardProps) {
  const [selectedTeam, setSelectedTeam] = useState("all");

  const activeMembers = useMemo(
    () => members.filter((m) => m.is_active),
    [members]
  );

  const teams = useMemo(() => {
    const unique = new Set<string>();
    for (const m of activeMembers) {
      if (m.team?.trim()) unique.add(m.team.trim());
    }
    return ["all", ...Array.from(unique).sort()];
  }, [activeMembers]);

  const stats = useMemo(() => {
    const filteredMembers =
      selectedTeam === "all"
        ? activeMembers
        : activeMembers.filter((m) => m.team?.trim() === selectedTeam);

    const memberIds = new Set(filteredMembers.map((m) => m.id));

    const scopedTasks =
      selectedTeam === "all"
        ? tasks
        : tasks.filter((t) => t.assignee_id && memberIds.has(t.assignee_id));

    const completedCount = scopedTasks.filter(
      (t) =>
        t.status === "done" &&
        Boolean(t.completed_at && t.completed_at >= sevenDaysAgoIso)
    ).length;

    const prevCompletedCount = scopedTasks.filter(
      (t) =>
        t.status === "done" &&
        Boolean(
          t.completed_at &&
            t.completed_at >= fourteenDaysAgoIso &&
            t.completed_at < sevenDaysAgoIso
        )
    ).length;

    const activeRedoCount = scopedTasks.filter(
      (t) => t.status === "redo"
    ).length;

    const currStandupKeys = new Set<string>();
    const prevStandupKeys = new Set<string>();

    for (const s of standups) {
      if (selectedTeam !== "all" && !memberIds.has(s.member_id)) continue;
      const day = new Date(s.created_at).toLocaleDateString("en-CA", {
        timeZone: "Asia/Kolkata",
      });
      const key = `${s.member_id}:${day}`;
      if (s.created_at >= sevenDaysAgoIso) {
        currStandupKeys.add(key);
      } else if (s.created_at >= fourteenDaysAgoIso) {
        prevStandupKeys.add(key);
      }
    }

    const expectedStandups = filteredMembers.length * 7;
    const standupRate =
      expectedStandups > 0
        ? Math.min(100, Math.round((currStandupKeys.size / expectedStandups) * 100))
        : 0;
    const prevStandupRate =
      expectedStandups > 0
        ? Math.min(100, Math.round((prevStandupKeys.size / expectedStandups) * 100))
        : 0;

    return {
      completedCount,
      completedTrend: makeTrend(completedCount, prevCompletedCount, "", true),
      activeRedoCount,
      redoTrend: makeTrend(activeRedoCount, activeRedoCount, "", false),
      standupRate,
      standupTrend: makeTrend(standupRate, prevStandupRate, "%", true),
      standupCount: currStandupKeys.size,
      memberCount: filteredMembers.length,
      meetingsTrend: makeTrend(meetingsLast7d, meetingsPrev7d, "", true),
    };
  }, [
    selectedTeam,
    activeMembers,
    tasks,
    standups,
    meetingsLast7d,
    meetingsPrev7d,
    sevenDaysAgoIso,
    fourteenDaysAgoIso,
  ]);

  return (
    <div className="panel p-6 space-y-5">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5">
          <h2 className="text-base font-medium text-chalk whitespace-nowrap">
            Weekly Sprint Digest
          </h2>
          <p className="text-xs text-mute font-mono whitespace-nowrap">
            {rangeLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {teams.map((team) => (
            <button
              key={team}
              type="button"
              onClick={() => setSelectedTeam(team)}
              className={`px-3 py-1.5 rounded-md text-[11px] font-mono uppercase tracking-wider transition cursor-pointer ${
                selectedTeam === team
                  ? "bg-volt text-ink font-medium"
                  : "bg-raised border border-line text-mute hover:text-chalk"
              }`}
            >
              {team === "all" ? "All Teams" : team.replaceAll("_", " ")}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Completed (7d) */}
        <div className="rounded-xl bg-raised/50 border border-line p-3.5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-mute">
            <span className="readout text-[10px]">Completed (7d)</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-volt-ink" />
          </div>
          <p className="text-2xl font-semibold text-chalk tnum">
            {stats.completedCount}
          </p>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] text-mute truncate">
              {stats.memberCount} active member{stats.memberCount === 1 ? "" : "s"}
            </p>
            <TrendBadge trend={stats.completedTrend} />
          </div>
        </div>

        {/* Active Redos */}
        <div className="rounded-xl bg-raised/50 border border-line p-3.5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-mute">
            <span className="readout text-[10px]">Active Redos</span>
            <RotateCcw className="w-3.5 h-3.5 text-alert" />
          </div>
          <p
            className={`text-2xl font-semibold tnum ${
              stats.activeRedoCount > 0 ? "text-alert" : "text-chalk"
            }`}
          >
            {stats.activeRedoCount}
          </p>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] text-mute truncate">Currently in redo</p>
            <TrendBadge trend={stats.redoTrend} />
          </div>
        </div>

        {/* Standup Rate */}
        <div className="rounded-xl bg-raised/50 border border-line p-3.5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-mute">
            <span className="readout text-[10px]">Standup Rate</span>
            <MessageSquareText className="w-3.5 h-3.5 text-sky-400" />
          </div>
          <p className="text-2xl font-semibold text-chalk tnum">
            {stats.standupRate}%
          </p>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] text-mute truncate">
              {stats.standupCount} check-in{stats.standupCount === 1 ? "" : "s"} (7d)
            </p>
            <TrendBadge trend={stats.standupTrend} />
          </div>
        </div>

        {/* Meetings (7d) */}
        <div className="rounded-xl bg-raised/50 border border-line p-3.5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-mute">
            <span className="readout text-[10px]">Meetings (7d)</span>
            <Calendar className="w-3.5 h-3.5 text-amber-300" />
          </div>
          <p className="text-2xl font-semibold text-chalk tnum">
            {meetingsLast7d}
          </p>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] text-mute truncate">Scheduled this week</p>
            <TrendBadge trend={stats.meetingsTrend} />
          </div>
        </div>
      </div>
    </div>
  );
}