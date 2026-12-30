import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AddMemberForm from "./AddMemberForm";
import TeamDirectoryTable from "./TeamDirectoryTable";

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

      <TeamDirectoryTable
        members={members ?? []}
        currentMemberId={currentMember.id}
      />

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