import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/admin";

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM = (process.env.EMAIL_FROM || "DDev Hub <noreply@hub.ddev.codes>").replace(/^["']|["']$/g, "");
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@ddev.codes").replace(/^["']|["']$/g, "");
export const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL || "https://hub.ddev.codes";

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string | string[];
  subject: string;
  html: string;
}) {
  const recipients = Array.isArray(to) ? to.filter(Boolean) : [to];
  if (!recipients.length) return { skipped: true };

  const { error } = await resend.emails.send({
    from: FROM,
    to: recipients.length === 1 ? recipients[0] : FROM,
    bcc: recipients.length > 1 ? recipients : undefined,
    replyTo: ADMIN_EMAIL,
    subject,
    html,
  });

  if (error) {
    console.error("[Resend Error]", error);
    return { error: error.message };
  }
  return { success: true };
}

/**
 * Fetches active member emails matching the given department/team tags.
 * If tags include "all", returns every active member.
 */
export async function getMemberEmailsByTags(tags: string[]): Promise<string[]> {
  const admin = createAdminClient();
  const { data: members } = await admin
    .from("team_members")
    .select("email, department, team")
    .eq("is_active", true);

  if (!members?.length) return [];

  const normalized = tags.map((t) => t.trim().toLowerCase());
  if (normalized.includes("all")) {
    return members.map((m) => m.email).filter(Boolean);
  }

  return members
    .filter((m) => {
      const dept = (m.department ?? "").toLowerCase();
      const team = (m.team ?? "").toLowerCase();
      return normalized.includes(dept) || normalized.includes(team);
    })
    .map((m) => m.email)
    .filter(Boolean);
}

function wrapLayout(title: string, bodyHtml: string) {
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#0b0d0e; color:#e5e7eb; padding:32px 16px;">
      <div style="max-width:560px; margin:0 auto; background:#14171a; border:1px solid #262b30; border-radius:12px; overflow:hidden;">
        <div style="padding:20px 24px; border-bottom:1px solid #262b30;">
          <p style="margin:0; font-size:11px; letter-spacing:0.12em; text-transform:uppercase; color:#c8f04a;">DDev Hub</p>
          <h1 style="margin:6px 0 0; font-size:20px; font-weight:600; color:#f9fafb;">${title}</h1>
        </div>
        <div style="padding:24px; font-size:14px; line-height:1.6; color:#d1d5db;">
          ${bodyHtml}
        </div>
        <div style="padding:16px 24px; border-top:1px solid #262b30; font-size:12px; color:#9ca3af;">
          Automated notification from DDev Hub. Need help? Contact <a href="mailto:${ADMIN_EMAIL}" style="color:#c8f04a; text-decoration:none;">${ADMIN_EMAIL}</a>.
        </div>
      </div>
    </div>
  `;
}

// 1. Welcome email for new member
export function welcomeMemberEmail({
  fullName,
  email,
  tempPassword,
  isNewJoiner,
}: {
  fullName: string;
  email: string;
  tempPassword: string;
  isNewJoiner: boolean;
}) {
  const onboardingBlock = isNewJoiner
    ? `<p style="background:#1c2112; border:1px solid #c8f04a44; padding:12px 14px; border-radius:8px; color:#e5f99d;">
         <strong>Onboarding Required:</strong> Please complete your onboarding formalities in the portal before accessing the full workspace.
       </p>`
    : "";

  return {
    subject: "Welcome to DDev Hub — Your Login Credentials",
    html: wrapLayout(
      `Welcome to DDev Hub, ${fullName}!`,
      `
        <p>Your account has been created on <strong>DDev Hub</strong>.</p>
        ${onboardingBlock}
        <div style="background:#0f1215; border:1px solid #262b30; border-radius:8px; padding:14px; margin:16px 0;">
          <p style="margin:0 0 6px;"><strong>Portal Link:</strong> <a href="${APP_URL}/login" style="color:#c8f04a;">${APP_URL}/login</a></p>
          <p style="margin:0 0 6px;"><strong>Login Email:</strong> <code>${email}</code></p>
          <p style="margin:0;"><strong>Temporary Password:</strong> <code>${tempPassword}</code></p>
        </div>
        <p><strong>Important:</strong> You will be prompted to change your password on your first login. Your new password must follow our policy:</p>
        <ul style="margin:8px 0 16px; padding-left:20px;">
          <li>At least 8 characters</li>
          <li>At least 1 uppercase letter (A-Z)</li>
          <li>At least 1 lowercase letter (a-z)</li>
          <li>At least 1 number (0-9)</li>
          <li>At least 1 special character (!@#$%^&*...)</li>
        </ul>
        <a href="${APP_URL}/login" style="display:inline-block; background:#c8f04a; color:#0b0d0e; font-weight:600; text-decoration:none; padding:10px 18px; border-radius:8px;">Log In to DDev Hub</a>
      `
    ),
  };
}

// 2. Password changed alert
export function passwordChangedEmail({ fullName }: { fullName: string }) {
  return {
    subject: "Security Alert: Your DDev Hub password was changed",
    html: wrapLayout(
      "Password Changed",
      `
        <p>Hi ${fullName},</p>
        <p>Your DDev Hub account password was just updated successfully.</p>
        <p style="background:#261414; border:1px solid #ef444455; padding:12px 14px; border-radius:8px; color:#fca5a5;">
          If you did not make this change, please contact the admin immediately at <a href="mailto:${ADMIN_EMAIL}" style="color:#f87171;">${ADMIN_EMAIL}</a>.
        </p>
      `
    ),
  };
}

// 3. Meeting scheduled email
export function meetingScheduledEmail({
  title,
  scheduledAt,
  meetUrl,
  notesUrl,
  targetTags,
  createdByName,
}: {
  title: string;
  scheduledAt: string;
  meetUrl?: string | null;
  notesUrl?: string | null;
  targetTags: string[];
  createdByName: string;
}) {
  const formattedTime = new Date(scheduledAt).toLocaleString("en-IN", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });

  return {
    subject: `Meeting Scheduled: ${title}`,
    html: wrapLayout(
      title,
      `
        <p>A new meeting has been scheduled by <strong>${createdByName}</strong>.</p>
        <div style="background:#0f1215; border:1px solid #262b30; border-radius:8px; padding:14px; margin:16px 0;">
          <p style="margin:0 0 6px;"><strong>Time:</strong> ${formattedTime} IST</p>
          <p style="margin:0 0 6px;"><strong>Teams:</strong> ${targetTags.join(", ")}</p>
          ${meetUrl ? `<p style="margin:0 0 6px;"><strong>Meet Link:</strong> <a href="${meetUrl}" style="color:#c8f04a;">${meetUrl}</a></p>` : ""}
          ${notesUrl ? `<p style="margin:0;"><strong>Notes / Agenda:</strong> <a href="${notesUrl}" style="color:#c8f04a;">${notesUrl}</a></p>` : ""}
        </div>
        <a href="${APP_URL}/dashboard/meetings" style="display:inline-block; background:#c8f04a; color:#0b0d0e; font-weight:600; text-decoration:none; padding:10px 18px; border-radius:8px;">View in DDev Hub</a>
      `
    ),
  };
}

// 4a. Task assigned email
export function taskAssignedEmail({
  title,
  project,
  assignedBy,
  dueDate,
  priority,
}: {
  title: string;
  project: string;
  assignedBy: string;
  dueDate?: string | null;
  priority: string;
}) {
  return {
    subject: `New Task Assigned: ${title}`,
    html: wrapLayout(
      "New Task Assigned",
      `
        <p>You have been assigned a new task on <strong>DDev Hub</strong>.</p>
        <div style="background:#0f1215; border:1px solid #262b30; border-radius:8px; padding:14px; margin:16px 0;">
          <p style="margin:0 0 6px;"><strong>Task:</strong> ${title}</p>
          <p style="margin:0 0 6px;"><strong>Project:</strong> ${project}</p>
          <p style="margin:0 0 6px;"><strong>Priority:</strong> ${priority.toUpperCase()}</p>
          <p style="margin:0 0 6px;"><strong>Assigned by:</strong> ${assignedBy}</p>
          <p style="margin:0;"><strong>Deadline:</strong> ${dueDate || "No deadline set"}</p>
        </div>
        <p>Please check the portal for full details and start working on it.</p>
        <a href="${APP_URL}/dashboard/tasks" style="display:inline-block; background:#c8f04a; color:#0b0d0e; font-weight:600; text-decoration:none; padding:10px 18px; border-radius:8px;">Open Tasks</a>
      `
    ),
  };
}

// 4b. Task reviewed (accepted / declined) email
export function taskReviewedEmail({
  title,
  decision,
  reviewerName,
  note,
}: {
  title: string;
  decision: "accept" | "decline";
  reviewerName: string;
  note?: string | null;
}) {
  const accepted = decision === "accept";
  return {
    subject: accepted
      ? `Task Accepted: ${title}`
      : `Task Declined (Changes Requested): ${title}`,
    html: wrapLayout(
      accepted ? "Task Accepted" : "Task Declined",
      `
        <p>Your task <strong>${title}</strong> has been reviewed and <strong>${accepted ? "accepted" : "declined"}</strong> by <strong>${reviewerName}</strong>.</p>
        ${
          !accepted && note
            ? `<div style="background:#261414; border:1px solid #ef444455; padding:12px 14px; border-radius:8px; color:#fca5a5; margin:14px 0;">
                 <strong>Reviewer Note:</strong><br/>${note}
               </div>`
            : ""
        }
        <a href="${APP_URL}/dashboard/tasks" style="display:inline-block; background:#c8f04a; color:#0b0d0e; font-weight:600; text-decoration:none; padding:10px 18px; border-radius:8px;">View Task in DDev Hub</a>
      `
    ),
  };
}

// 5. Announcement email
export function announcementEmail({
  title,
  body,
  announcedBy,
  tags,
}: {
  title: string;
  body: string;
  announcedBy: string;
  tags: string[];
}) {
  return {
    subject: `Announcement: ${title}`,
    html: wrapLayout(
      title,
      `
        <p style="font-size:12px; color:#9ca3af; margin-top:0;">
          Announced by <strong style="color:#e5e7eb;">${announcedBy}</strong> • Audience: ${tags.join(", ")}
        </p>
        <div style="background:#0f1215; border:1px solid #262b30; border-radius:8px; padding:16px; margin:16px 0; white-space:pre-line;">
          ${body}
        </div>
        <a href="${APP_URL}/dashboard/announcements" style="display:inline-block; background:#c8f04a; color:#0b0d0e; font-weight:600; text-decoration:none; padding:10px 18px; border-radius:8px;">View on DDev Hub</a>
      `
    ),
  };
}

export function taskDeadlineEmail({
  title,
  project,
  dueDate,
  type,
}: {
  title: string;
  project: string;
  dueDate: string;
  type: "due_soon" | "overdue";
}) {
  const isOverdue = type === "overdue";
  const subject = isOverdue
    ? `[Overdue] ${title} (${project})`
    : `[Due Soon] ${title} (${project})`;

  const heading = isOverdue
    ? "Task Overdue"
    : "Task Deadline Approaching";

  const message = isOverdue
    ? `Your task <strong>${title}</strong> for <strong>${project}</strong> is past its deadline (${dueDate}). Please update its status or submit it for review.`
    : `Your task <strong>${title}</strong> for <strong>${project}</strong> is due soon (<strong>${dueDate}</strong>).`;

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #111;">
      <h2 style="margin-bottom: 8px; color: ${isOverdue ? "#dc2626" : "#b45309"};">
        ${heading}
      </h2>
      <p style="margin: 0 0 16px;">${message}</p>
      <p style="margin: 0; font-size: 13px; color: #555;">
        Open DDev Hub to view details, add notes, or update progress.
      </p>
    </div>
  `;

  return { subject, html };
}