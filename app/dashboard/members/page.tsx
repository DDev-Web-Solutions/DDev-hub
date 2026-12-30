import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AddMemberForm from "./AddMemberForm";
import MemberRowActions from "./MemberRowActions";

function getStatusBadge(status: string | null, isActive: boolean) {
  if (!isActive) {
    return { label: "Deactivated", className: "bg-alert/15 text-alert" };
  }
  switch (status) {
    case "working":
      return { label: "Working", className: "bg-sky-500/15 text-sky-300" };
    case "busy_pa":
      return { label: "Busy (P/A)", className: "bg-amber-500/15 text-amber-300" };
    case "leave":
      return { label: "Leave", className: "bg-alert/15 text-alert" };
    default:
      return { label: "Available", className: "bg-volt-wash text-volt-ink" };
  }
}

export default async function MembersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) redirect("/login");

  const { data: currentMember } = await supabase
    .from("team_members")
    .select("id, role, department")
    .eq("email", user.email)
    .eq("is_active", true)
    .single();

  if (
    !currentMember ||
    currentMember.department?.trim().toLowerCase() !== "leadership"
  ) {
    redirect("/dashboard");
  }

  const [{ data: members }, { data: logs }] = await Promise.all([
    supabase
      .from("team_members")
      .select(
        "id, full_name, email, role, department, team, availability_status, is_active, must_change_password"
      )
      .order("created_at", { ascending: true }),
    supabase
      .from("audit_logs")
      .select("id, action, target_info, created_at")
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  return (
    <div className="w-full space-y-8">
      <AddMemberForm />

      <div className="panel overflow-hidden">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between">
          <h2 className="text-lg font-medium text-chalk">Team Directory</h2>
          <span className="readout">{members?.length ?? 0} total</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-left">
                <th className="py-3 px-4 readout">Name</th>
                <th className="py-3 px-4 readout">Department</th>
                <th className="py-3 px-4 readout">Team</th>
                <th className="py-3 px-4 readout">Email</th>
                <th className="py-3 px-4 readout">Status</th>
                <th className="py-3 px-4 readout">Role / Kill Switch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {!members?.length ? (
                <tr>
                  <td colSpan={6} className="py-6 px-4 text-sm text-mute">
                    No team members found.
                  </td>
                </tr>
              ) : (
                members.map((m) => {
                  const badge = getStatusBadge(
                    m.availability_status,
                    m.is_active
                  );
                  return (
                    <tr key={m.id} className="hover:bg-raised/40 transition">
                      <td className="py-4 px-4 whitespace-nowrap">
                        <p className="text-sm font-medium text-chalk">
                          {m.full_name}
                        </p>
                      </td>
                      <td className="py-4 px-4 text-sm text-mute whitespace-nowrap">
                        {m.department}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className="readout px-2 py-0.5 rounded bg-raised text-chalk/90">
                          {m.team || "—"}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-xs text-mute font-mono whitespace-nowrap">
                        {m.email}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`readout px-2 py-0.5 rounded ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          {m.must_change_password && (
                            <span className="text-[11px] text-alert">
                              Password reset pending
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <MemberRowActions
                          memberId={m.id}
                          email={m.email}
                          role={m.role}
                          isActive={m.is_active}
                          isSelf={m.id === currentMember.id}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Log */}
      <div className="panel overflow-hidden">
        <div className="px-6 py-4 border-b border-line">
          <h2 className="text-lg font-medium text-chalk">Recent Audit Log</h2>
        </div>
        {!logs?.length ? (
          <p className="text-sm text-mute p-6">
            No sensitive events recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-line">
            {logs.map((log) => (
              <div
                key={log.id}
                className="px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="readout px-2 py-0.5 rounded bg-raised text-volt-ink">
                    {log.action}
                  </span>
                  <span className="text-mute font-mono">
                    {JSON.stringify(log.target_info)}
                  </span>
                </div>
                <span className="text-mute font-mono">
                  {new Date(log.created_at).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Asia/Kolkata",
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}