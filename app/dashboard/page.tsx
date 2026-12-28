import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();

  const [{ count: openTasks }, { count: doneTasks }, { count: memberCount }] =
    await Promise.all([
      supabase
        .from("tasks")
        .select("*", { count: "exact", head: true })
        .neq("status", "done"),
      supabase
        .from("tasks")
        .select("*", { count: "exact", head: true })
        .eq("status", "done"),
      supabase
        .from("team_members")
        .select("*", { count: "exact", head: true })
        .eq("is_active", true),
    ]);

  const { data: recentTasks } = await supabase
    .from("tasks")
    .select("id, title, project, status, priority, due_date")
    .order("created_at", { ascending: false })
    .limit(5);

  return (
    <div className="w-full space-y-8">
      <div className="flex items-end justify-between gap-4">
        {/* <div>
          <p className="readout">Workspace</p>
          <h1 className="text-3xl font-semibold text-chalk mt-1">Overview</h1>
        </div> */}
        <Link
          href="/dashboard/tasks"
          className="px-4 py-2 rounded-lg bg-volt text-ink text-sm font-medium hover:opacity-90 transition"
        >
          View Tasks
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="panel p-5 space-y-1">
          <p className="readout">Open Tasks</p>
          <p className="text-3xl font-semibold tnum text-chalk">
            {openTasks ?? 0}
          </p>
        </div>
        <div className="panel p-5 space-y-1">
          <p className="readout">Completed</p>
          <p className="text-3xl font-semibold tnum text-volt-ink">
            {doneTasks ?? 0}
          </p>
        </div>
        <div className="panel p-5 space-y-1">
          <p className="readout">Active Members</p>
          <p className="text-3xl font-semibold tnum text-chalk">
            {memberCount ?? 0}
          </p>
        </div>
      </div>

      <div className="panel p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium text-chalk">Recent Tasks</h2>
          <Link
            href="/dashboard/tasks"
            className="text-xs text-volt-ink hover:underline"
          >
            See all →
          </Link>
        </div>

        {!recentTasks?.length ? (
          <p className="text-sm text-mute py-4">
            No tasks yet. Head to Tasks to create your first item.
          </p>
        ) : (
          <div className="divide-y divide-line">
            {recentTasks.map((task) => (
              <div
                key={task.id}
                className="py-3 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-medium text-chalk">{task.title}</p>
                  <p className="text-xs text-mute">
                    {task.project} {task.due_date ? `• Due ${task.due_date}` : ""}
                  </p>
                </div>
                <span className="readout px-2.5 py-1 rounded bg-volt-wash text-volt-ink">
                  {task.status.replace("_", " ")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}