import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import TasksClient from "./TasksClient";

export default async function TasksPage() {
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

  if (!currentMember) redirect("/login");

  const [{ data: tasks }, { data: members }] = await Promise.all([
    supabase
      .from("tasks")
      .select(
        "id, title, description, project, status, priority, due_date, created_at, doc_url, assignee_id, created_by, review_comment, assignee:team_members!tasks_assignee_id_fkey(full_name), creator:team_members!tasks_created_by_fkey(full_name, role)"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("team_members")
      .select(
        "id, full_name, role, team, availability_status, leave_return_date"
      )
      .eq("is_active", true)
      .order("full_name", { ascending: true }),
  ]);

  return (
    <div className="w-full space-y-6">
      {/* <div>
        <p className="readout">Workspace</p>
        <h1 className="text-3xl font-semibold text-chalk mt-1">Tasks</h1>
      </div> */}

      <TasksClient
        tasks={(tasks ?? []) as any}
        members={members ?? []}
        currentMember={currentMember}
      />
    </div>
  );
}