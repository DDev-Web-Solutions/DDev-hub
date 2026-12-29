"use client";

import { useState, useRef } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { createTeamMember } from "./actions";
import {
  DEPARTMENTS,
  TEAMS_BY_DEPARTMENT,
  type Department,
} from "@/lib/orgStructure";

export default function AddMemberForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [loading, setLoading] = useState(false);
  const [department, setDepartment] = useState<Department>("Engineering");
  const [team, setTeam] = useState<string>(
    TEAMS_BY_DEPARTMENT["Engineering"][0]
  );

  const handleDepartmentChange = (value: string) => {
    const nextDept = value as Department;
    setDepartment(nextDept);
    const nextTeams = TEAMS_BY_DEPARTMENT[nextDept] ?? [];
    setTeam(nextTeams[0] ?? "");
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;

    const formData = new FormData(e.currentTarget);
    setLoading(true);

    try {
      const res = await createTeamMember(formData);

      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success("Account created! Share the temp password securely.");
        formRef.current?.reset();
        setDepartment("Engineering");
        setTeam(TEAMS_BY_DEPARTMENT["Engineering"][0]);
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const availableTeams = TEAMS_BY_DEPARTMENT[department] ?? [];

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="panel p-6 space-y-4">
      <div>
        <h2 className="text-lg font-medium text-chalk">Add Team Member</h2>
        <p className="text-xs text-mute mt-0.5">
          Only <span className="text-chalk">.ddev@gmail.com</span> emails are
          allowed. They will be forced to reset this password on first login.
        </p>
      </div>

      <fieldset
        disabled={loading}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 disabled:opacity-60 transition-opacity"
      >
        <div className="space-y-1.5">
          <label className="readout block">Full Name</label>
          <input
            name="full_name"
            required
            placeholder="e.g., Rohan Das"
            className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt disabled:cursor-not-allowed"
          />
        </div>

        <div className="space-y-1.5">
          <label className="readout block">Work Email</label>
          <input
            name="email"
            type="email"
            required
            placeholder="rohan.ddev@gmail.com"
            className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt disabled:cursor-not-allowed"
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
            className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk font-mono focus:outline-none focus:border-volt disabled:cursor-not-allowed"
          />
        </div>

        <div className="space-y-1.5">
          <label className="readout block">Role</label>
          <select
            name="role"
            defaultValue="member"
            className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt disabled:cursor-not-allowed"
          >
            <option value="co_founder">Co-founder</option>
            <option value="lead">Lead</option>
            <option value="member">Member</option>
            <option value="intern">Intern</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="readout block">Department</label>
          <select
            name="department"
            value={department}
            onChange={(e) => handleDepartmentChange(e.target.value)}
            required
            className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt disabled:cursor-not-allowed"
          >
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="readout block">Team</label>
          <select
            name="team"
            value={team}
            onChange={(e) => setTeam(e.target.value)}
            required={availableTeams.length > 0}
            className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt disabled:cursor-not-allowed"
          >
            {availableTeams.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <label
          className={`flex items-center gap-2 text-sm text-chalk md:col-span-2 ${
            loading ? "cursor-not-allowed" : "cursor-pointer"
          }`}
        >
          <input
            type="checkbox"
            name="is_new_joiner"
            className="w-4 h-4 accent-[#c8f04a] disabled:cursor-not-allowed"
          />
          New Joiner? (Must complete onboarding formalities before accessing
          dashboard)
        </label>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-volt text-ink font-medium text-sm hover:opacity-90 transition cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating...
              </>
            ) : (
              "Create Account"
            )}
          </button>
        </div>
      </fieldset>
    </form>
  );
}