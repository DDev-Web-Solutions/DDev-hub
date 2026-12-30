"use client";

import Link from "next/link";
import { ShieldAlert, KeyRound, ArrowRight } from "lucide-react";

type PasswordExpiryBannerProps = {
  daysLeft: number;
  maxAgeDays?: number;
  changePasswordHref?: string;
};

export default function PasswordExpiryBanner({
  daysLeft,
  maxAgeDays = 45,
  changePasswordHref = "/reset-password",
}: PasswordExpiryBannerProps) {
  const isUrgent = daysLeft <= 2;

  return (
    <div
      role="alert"
      className={`mb-6 rounded-xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        isUrgent
          ? "border-red-500/40 bg-red-500/10 text-red-200"
          : "border-amber-400/40 bg-amber-400/10 text-amber-200"
      }`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <div
          className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
            isUrgent
              ? "bg-red-500/20 text-red-400"
              : "bg-amber-400/20 text-amber-300"
          }`}
        >
          {isUrgent ? (
            <ShieldAlert className="w-4 h-4" />
          ) : (
            <KeyRound className="w-4 h-4" />
          )}
        </div>

        <div className="min-w-0">
          <p className="text-sm font-medium text-chalk">
            Password expires in {daysLeft} day{daysLeft === 1 ? "" : "s"}
          </p>
          <p className="text-xs text-mute mt-0.5">
            For security, DDev Hub passwords expire every {maxAgeDays} days.
            Update yours now to avoid being redirected.
          </p>
        </div>
      </div>

      <Link
        href={changePasswordHref}
        className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition shrink-0 ${
          isUrgent
            ? "bg-red-500 text-white hover:bg-red-400"
            : "bg-amber-400 text-ink hover:opacity-90"
        }`}
      >
        Reset Password
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}