"use client";

import { CheckCircle2, Circle } from "lucide-react";
import { PASSWORD_RULES } from "@/lib/passwordPolicy";

export default function PasswordChecklist({ password }: { password: string }) {
  return (
    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
      {PASSWORD_RULES.map((rule) => {
        const passed = rule.test(password);
        return (
          <li
            key={rule.id}
            className={`flex items-center gap-1.5 text-[11px] font-mono transition ${
              passed ? "text-volt-ink" : "text-mute"
            }`}
          >
            {passed ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Circle className="w-3.5 h-3.5 shrink-0 opacity-60" />
            )}
            <span>{rule.label}</span>
          </li>
        );
      })}
    </ul>
  );
}