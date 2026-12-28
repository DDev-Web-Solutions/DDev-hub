"use client";

import { useState } from "react";
import { updateMemberRole, toggleMemberActive } from "./actions";

export default function MemberRowActions({
  memberId,
  email,
  role,
  isActive,
  isSelf,
}: {
  memberId: string;
  email: string;
  role: string;
  isActive: boolean;
  isSelf: boolean;
}) {
  const [busy, setBusy] = useState(false);

  const handleRole = async (newRole: string) => {
    setBusy(true);
    await updateMemberRole(memberId, newRole);
    setBusy(false);
  };

  const handleToggle = async () => {
    setBusy(true);
    await toggleMemberActive(memberId, email, !isActive);
    setBusy(false);
  };

  return (
    <div className="flex items-center gap-2">
      <select
        value={role}
        disabled={busy || isSelf}
        onChange={(e) => handleRole(e.target.value)}
        className="px-2 py-1 rounded bg-raised border border-line text-xs text-chalk focus:outline-none focus:border-volt disabled:opacity-50"
      >
        <option value="owner">owner</option>
        <option value="co_founder">co_founder</option>
        <option value="lead">lead</option>
        <option value="member">member</option>
        <option value="intern">intern</option>
      </select>

      {!isSelf && (
        <button
          disabled={busy}
          onClick={handleToggle}
          className={`px-2.5 py-1 rounded text-xs font-medium transition cursor-pointer disabled:opacity-50 ${
            isActive
              ? "bg-alert/15 text-alert hover:bg-alert/25"
              : "bg-volt-wash text-volt-ink hover:opacity-90"
          }`}
        >
          {isActive ? "Deactivate" : "Reactivate"}
        </button>
      )}
    </div>
  );
}