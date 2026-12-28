import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DecisionsClient from "./DecisionsClient";

export default async function DecisionsPage() {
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

  if (!currentMember) redirect("/login");

  const [{ data: decisions }, { data: shippedTasks }] = await Promise.all([
    supabase
      .from("decisions")
      .select(
        "id, title, decision, reasoning, category, created_at, approver:team_members!decisions_approved_by_fkey(full_name)"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("tasks")
      .select(
        "id, title, project, assignee:team_members!tasks_assignee_id_fkey(full_name)"
      )
      .eq("status", "done")
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  const canManage = ["owner", "co_founder", "lead"].includes(currentMember.role);

  return (
    <div className="w-full space-y-6">
      {/* <div>
        <p className="readout">Knowledge</p>
        <h1 className="text-3xl font-semibold text-chalk mt-1">
          Decisions & Changelog
        </h1>
      </div> */}

      <DecisionsClient
        decisions={(decisions ?? []) as any}
        shippedTasks={(shippedTasks ?? []) as any}
        canManage={canManage}
      />
    </div>
  );
}