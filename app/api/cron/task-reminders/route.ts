import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail, taskDeadlineEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

function formatISTDate(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const admin = createAdminClient();
  const { data: tasks, error } = await admin
    .from("tasks")
    .select(
      "id, title, project, status, due_date, due_soon_notified_at, overdue_notified_at, assignee:team_members!tasks_assignee_id_fkey(email, full_name)"
    )
    .neq("status", "done")
    .not("due_date", "is", null)
    .not("assignee_id", "is", null);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const now = new Date();
  const todayIST = now.toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  }); // YYYY-MM-DD

  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const tomorrowIST = tomorrow.toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  }); // YYYY-MM-DD

  let overdueSent = 0;
  let dueSoonSent = 0;

  for (const task of tasks ?? []) {
    const assignee = Array.isArray(task.assignee)
      ? task.assignee[0]
      : task.assignee;
    const email = assignee?.email;
    const assigneeName = assignee?.full_name ?? "assignee";
    const dueDate = task.due_date;

    if (!email || !dueDate) continue;

    const dueDateStr = dueDate.slice(0, 10);
    const formattedDue = formatISTDate(dueDate);

    // 1. Overdue: due_date is before today (IST)
    if (dueDateStr < todayIST && !task.overdue_notified_at) {
      const { subject, html } = taskDeadlineEmail({
        title: task.title,
        project: task.project,
        dueDate: formattedDue,
        type: "overdue",
      });
      await sendEmail({ to: email, subject, html });
      await admin
        .from("tasks")
        .update({ overdue_notified_at: now.toISOString() })
        .eq("id", task.id);

      await admin.from("task_notes").insert({
        task_id: task.id,
        author_id: null,
        note_type: "comment",
        body: `Auto-reminder sent: Task is overdue (was due ${formattedDue}). Email sent to ${assigneeName}.`,
      });

      overdueSent++;
      continue;
    }

    // 2. Due Soon: due_date is today or tomorrow (IST)
    if (
      (dueDateStr === todayIST || dueDateStr === tomorrowIST) &&
      !task.due_soon_notified_at
    ) {
      const { subject, html } = taskDeadlineEmail({
        title: task.title,
        project: task.project,
        dueDate: formattedDue,
        type: "due_soon",
      });
      await sendEmail({ to: email, subject, html });
      await admin
        .from("tasks")
        .update({ due_soon_notified_at: now.toISOString() })
        .eq("id", task.id);

      await admin.from("task_notes").insert({
        task_id: task.id,
        author_id: null,
        note_type: "comment",
        body: `Auto-reminder sent: Task is due ${
          dueDateStr === todayIST ? "today" : "tomorrow"
        } (${formattedDue}). Email sent to ${assigneeName}.`,
      });

      dueSoonSent++;
    }
  }

  return NextResponse.json({
    ok: true,
    checked: tasks?.length ?? 0,
    dueSoonSent,
    overdueSent,
  });
}