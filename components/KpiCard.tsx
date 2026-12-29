import Link from "next/link";
import { Eye, ArrowUpRight } from "lucide-react";

type KpiCardProps = {
  label: string;
  value: React.ReactNode;
  subtext: string;
  valueClassName?: string;
  description: string;
  whereLabel: string;
  whereHref: string;
};

export function KpiCard({
  label,
  value,
  subtext,
  valueClassName = "text-chalk",
  description,
  whereLabel,
  whereHref,
}: KpiCardProps) {
  return (
    <div className="panel p-5 space-y-1 relative">
      <div className="flex items-start justify-between gap-2">
        <p className="readout">{label}</p>

        {/* Eye icon + hover tooltip */}
        <div className="relative group">
          <button
            type="button"
            aria-label={`About ${label}`}
            className="p-1 -mr-1 -mt-1 rounded text-mute hover:text-volt focus:text-volt focus:outline-none transition"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>

          <div
            role="tooltip"
            className="pointer-events-none opacity-0 invisible group-hover:pointer-events-auto group-hover:opacity-100 group-hover:visible group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-focus-within:visible transition-all duration-150 absolute right-0 top-full mt-2 w-64 z-30 rounded-lg border border-line bg-ink/95 backdrop-blur p-3 shadow-xl space-y-2"
          >
            <p className="text-xs text-chalk leading-relaxed">{description}</p>
            <div className="pt-2 border-t border-line flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase tracking-wider text-mute">
                See exact data
              </span>
              <Link
                href={whereHref}
                className="inline-flex items-center gap-1 text-xs font-medium text-volt hover:underline"
              >
                {whereLabel}
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      <p className={`text-3xl font-semibold tnum ${valueClassName}`}>{value}</p>
      <p className="text-xs text-mute">{subtext}</p>
    </div>
  );
}