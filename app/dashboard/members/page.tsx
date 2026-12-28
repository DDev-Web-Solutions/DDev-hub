import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AddMemberForm from "./AddMemberForm";
import MemberRowActions from "./MemberRowActions";

export default async function MembersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) redirect("/login");

  const { data: currentMember } = await supabase
    .from("team_members")
    .select("id, role")
    .eq("email", user.email)
    .eq("is_active", true)
    .single();

  if (!currentMember || !["owner", "co_founder"].includes(currentMember.role)) {
    redirect("/dashboard");
  }

  const [{ data: members }, { data: logs }] = await Promise.all([
    supabase
      .from("team_members")
      .select(
        "id, full_name, email, role, department, is_active, must_change_password, is_new_joiner, onboarding_completed, availability_status, leave_return_date, created_at"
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
      {/* <div>
        <p className="readout">Administration</p>
        <h1 className="text-3xl font-semibold text-chalk mt-1">Team & Audit</h1>
      </div> */}

      <AddMemberForm />

      <div className="panel overflow-hidden">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between">
          <h2 className="text-lg font-medium text-chalk">Team Directory</h2>
          <span className="readout">{members?.length ?? 0} total</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-mute">
                <th className="px-6 py-3 readout font-normal">Name</th>
                <th className="px-6 py-3 readout font-normal">Email</th>
                <th className="px-6 py-3 readout font-normal">Status</th>
                <th className="px-6 py-3 readout font-normal">Role / Kill Switch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {members?.map((m) => (
                <tr key={m.id} className="hover:bg-raised/40 transition">
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-chalk">{m.full_name}</p>
                    <p className="text-xs text-mute">{m.department}</p>
                  </td>
                  <td className="px-6 py-3.5 text-mute font-mono text-xs">
                    {m.email}
                  </td>
                  <td className="px-6 py-3.5 space-y-1">
                    {!m.is_active ? (
                      <span className="readout px-2 py-0.5 rounded bg-alert/15 text-alert inline-block">
                        Deactivated
                      </span>
                    ) : m.is_new_joiner && !m.onboarding_completed ? (
                      <span className="readout px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 inline-block">
                        Onboarding
                      </span>
                    ) : (
                      <span className="readout px-2 py-0.5 rounded bg-volt-wash text-volt-ink inline-block">
                        {m.availability_status.replace("_", " ")}
                      </span>
                    )}
                    {m.must_change_password && (
                      <p className="text-[11px] text-alert">Password reset pending</p>
                    )}
                  </td>
                  <td className="px-6 py-3.5">
                    <MemberRowActions
                      memberId={m.id}
                      email={m.email}
                      role={m.role}
                      isActive={m.is_active}
                      isSelf={m.id === currentMember.id}
                    />
                  </td>
                </tr>
              ))}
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
          <p className="text-sm text-mute p-6">No sensitive events recorded yet.</p>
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