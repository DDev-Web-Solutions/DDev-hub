import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AddMemberForm from "./AddMemberForm";

export default async function MembersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) redirect("/login");

  const { data: currentMember } = await supabase
    .from("team_members")
    .select("role")
    .eq("email", user.email)
    .eq("is_active", true)
    .single();

  if (!currentMember || !["owner", "co_founder"].includes(currentMember.role)) {
    redirect("/dashboard");
  }

  const { data: members } = await supabase
    .from("team_members")
    .select("id, full_name, email, role, department, is_active, must_change_password, created_at")
    .order("created_at", { ascending: true });

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <p className="readout">Administration</p>
        <h1 className="text-3xl font-semibold text-chalk mt-1">Team Members</h1>
      </div>

      <AddMemberForm />

      <div className="panel overflow-hidden">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between">
          <h2 className="text-lg font-medium text-chalk">Active Directory</h2>
          <span className="readout">{members?.length ?? 0} total</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-mute">
                <th className="px-6 py-3 readout font-normal">Name</th>
                <th className="px-6 py-3 readout font-normal">Email</th>
                <th className="px-6 py-3 readout font-normal">Role</th>
                <th className="px-6 py-3 readout font-normal">Department</th>
                <th className="px-6 py-3 readout font-normal">Password</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {members?.map((m) => (
                <tr key={m.id} className="hover:bg-raised/50 transition">
                  <td className="px-6 py-3.5 font-medium text-chalk">
                    {m.full_name}
                  </td>
                  <td className="px-6 py-3.5 text-mute font-mono text-xs">
                    {m.email}
                  </td>
                  <td className="px-6 py-3.5">
                    <span className="readout px-2 py-0.5 rounded bg-volt-wash text-volt-ink">
                      {m.role.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-mute">{m.department}</td>
                  <td className="px-6 py-3.5 text-xs">
                    {m.must_change_password ? (
                      <span className="text-alert">Reset pending</span>
                    ) : (
                      <span className="text-volt-ink">Active</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}