"use client";

import { useState, useRef } from "react";
import { createTeamMember } from "./actions";

export default function AddMemberForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<{ error?: string; success?: string }>({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (formData: FormData) => {
    setLoading(true);
    setStatus({});

    const res = await createTeamMember(formData);
    setLoading(false);

    if (res?.error) {
      setStatus({ error: res.error });
    } else {
      setStatus({ success: "Account created! Share the temp password securely." });
      formRef.current?.reset();
    }
  };

  return (
    <form
      ref={formRef}
      action={handleSubmit}
      className="panel p-6 space-y-4"
    >
      <div>
        <h2 className="text-lg font-medium text-chalk">Add Team Member</h2>
        <p className="text-xs text-mute mt-0.5">
          Only <span className="text-chalk">.ddev@gmail.com</span> emails are allowed. They will be forced to reset this password on first login.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label className="readout block">Full Name</label>
          <input
            name="full_name"
            required
            placeholder="e.g., Rohan Das"
            className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
          />
        </div>

        <div className="space-y-1.5">
          <label className="readout block">Work Email</label>
          <input
            name="email"
            type="email"
            required
            placeholder="rohan.ddev@gmail.com"
            className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
          />
        </div>

        <div className="space-y-1.5">
          <label className="readout block">Temporary Password</label>
          <input
            name="temp_password"
            type="text"
            required
            minLength={8}
            placeholder="Min 8 characters"
            className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk font-mono focus:outline-none focus:border-volt"
          />
        </div>

        <div className="space-y-1.5">
          <label className="readout block">Role</label>
          <select
            name="role"
            defaultValue="member"
            className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
          >
            <option value="co_founder">Co-founder</option>
            <option value="lead">Lead</option>
            <option value="member">Member</option>
            <option value="intern">Intern</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="readout block">Department</label>
          <input
            name="department"
            defaultValue="Engineering"
            placeholder="Engineering, Design, Ops..."
            className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-chalk cursor-pointer md:col-span-2">
  <input
    type="checkbox"
    name="is_new_joiner"
    className="w-4 h-4 accent-[#c8f04a]"
  />
  New Joiner? (Must complete onboarding formalities before accessing dashboard)
</label>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 px-4 rounded-lg bg-volt text-ink font-medium text-sm hover:opacity-90 transition cursor-pointer disabled:opacity-50"
          >
            {loading ? "Creating..." : "Create Account"}
          </button>
        </div>
      </div>

      {status.error && <p className="text-xs text-alert">{status.error}</p>}
      {status.success && <p className="text-xs text-volt-ink">{status.success}</p>}
    </form>
  );
}