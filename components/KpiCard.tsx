"use client";

import Link from "next/link";
import { Eye, TrendingUp, TrendingDown, Minus } from "lucide-react";

export type KpiTrend = {
  direction: "up" | "down" | "flat";
  /** e.g., "+12%", "-2", "0" */
  label: string;
  /** Tooltip text, e.g., "Up from 5% in the previous 7 days" */
  tooltip: string;
  /** True when "up" is good (e.g., Completion). False when "down" is good (e.g., Overdue). */
  positiveWhenUp?: boolean;
};

type KpiCardProps = {
  label: string;
  value: React.ReactNode;
  valueClassName?: string;
  subtext?: string;
  description?: string;
  whereLabel?: string;
  whereHref?: string;
  trend?: KpiTrend;
};

function TrendIndicator({ trend }: { trend: KpiTrend }) {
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

export function KpiCard({
  label,
  value,
  valueClassName = "text-chalk",
  subtext,
  description,
  whereLabel,
  whereHref,
  trend,
}: KpiCardProps) {
  return (
    <div className="panel p-5 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <span className="readout">{label}</span>
        {description && (
          <span className="relative group inline-flex items-center shrink-0">
            <button
              type="button"
              aria-label={`About ${label}`}
              className="text-mute hover:text-volt focus:text-volt focus:outline-none transition"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            <span
              role="tooltip"
              className="pointer-events-none opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-150 absolute top-full right-0 mt-2 w-56 z-30 rounded-lg border border-line bg-ink/95 backdrop-blur p-2.5 shadow-xl text-[11px] font-normal normal-case tracking-normal text-chalk leading-relaxed text-left"
            >
              {description}
              {whereLabel && whereHref && (
                <Link
                  href={whereHref}
                  className="block mt-1.5 text-volt-ink hover:underline pointer-events-auto"
                >
                  Open {whereLabel} →
                </Link>
              )}
            </span>
          </span>
        )}
      </div>

      <p className={`text-3xl font-semibold tnum ${valueClassName}`}>{value}</p>

      {(subtext || trend) && (
        <div className="flex items-center justify-between gap-2">
          {subtext ? (
            <p className="text-xs text-mute truncate">{subtext}</p>
          ) : (
            <span />
          )}
          {trend && <TrendIndicator trend={trend} />}
        </div>
      )}
    </div>
  );
}