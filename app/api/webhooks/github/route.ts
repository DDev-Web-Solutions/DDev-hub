import crypto from "crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function verifySignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
) {
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) return false;
  const expected =
    "sha256=" +
    crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");

  const a = Buffer.from(signatureHeader);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function logWebhookNote(
  admin: ReturnType<typeof createAdminClient>,
  taskId: string,
  body: string
) {
  const { error } = await admin.from("task_notes").insert({
    task_id: taskId,
    note_type: "comment",
    body,
  });

  if (error) {
    console.error("[github webhook task_notes insert]", error.message);
  }
}

export async function POST(request: Request) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  const rawBody = await request.text();

  if (secret) {
    const signature = request.headers.get("x-hub-signature-256");
    if (!verifySignature(rawBody, signature, secret)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
  }

  const event = request.headers.get("x-github-event");
  if (!event || (event !== "push" && event !== "pull_request")) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  let payload: Record<string, any>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const admin = createAdminClient();

  // Extract branch name
  const branchName =
    event === "push"
      ? typeof payload.ref === "string"
        ? payload.ref.replace(/^refs\/heads\//, "")
        : null
      : payload.pull_request?.head?.ref ?? null;

  if (!branchName || branchName === "main" || branchName === "master") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  // Match task by exact github_branch
  const { data: task } = await admin
    .from("tasks")
    .select("id, status, github_branch")
    .eq("github_branch", branchName)
    .maybeSingle();

  if (!task) {
    return NextResponse.json({ ok: true, matched: false, branchName });
  }

  if (event === "push") {
    const commits = Array.isArray(payload.commits) ? payload.commits : [];
    const count = commits.length;
    if (count === 0) return NextResponse.json({ ok: true, matched: true });

    const latestMsg =
      commits[commits.length - 1]?.message?.split("\n")[0] || "update";
    const pusher = payload.pusher?.name || "someone";

    await admin
      .from("tasks")
      .update({ last_push_at: new Date().toISOString() })
      .eq("id", task.id);

    await logWebhookNote(
      admin,
      task.id,
      `Pushed ${count} commit${count > 1 ? "s" : ""} to ${branchName} by ${pusher} — "${latestMsg}"`
    );

    return NextResponse.json({ ok: true, event: "push", taskId: task.id });
  }

  // pull_request event
  const action = payload.action;
  const pr = payload.pull_request;
  if (!pr) return NextResponse.json({ ok: true, ignored: true });

  const prUrl: string = pr.html_url;
  const prNumber: number = pr.number;
  const prTitle: string = pr.title || "Pull Request";

  if (action === "opened" || action === "reopened") {
    await admin
      .from("tasks")
      .update({ github_pr_status: "open", github_pr_url: prUrl })
      .eq("id", task.id);

    await logWebhookNote(
      admin,
      task.id,
      `PR #${prNumber} ${action}: "${prTitle}" — ${prUrl}`
    );
  } else if (action === "closed" && pr.merged) {
    await admin
      .from("tasks")
      .update({ github_pr_status: "merged", github_pr_url: prUrl })
      .eq("id", task.id);

    await logWebhookNote(
      admin,
      task.id,
      `PR #${prNumber} merged into ${pr.base?.ref || "main"} — ${prUrl}`
    );
  } else if (action === "closed" && !pr.merged) {
    await admin
      .from("tasks")
      .update({ github_pr_status: "closed", github_pr_url: prUrl })
      .eq("id", task.id);

    await logWebhookNote(
      admin,
      task.id,
      `PR #${prNumber} closed without merging — ${prUrl}`
    );
  }

  return NextResponse.json({
    ok: true,
    event: "pull_request",
    action,
    taskId: task.id,
  });
}