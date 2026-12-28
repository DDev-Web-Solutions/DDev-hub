import { createAdminClient } from "@/lib/supabase/admin";

export async function logAudit(
  actorId: string | null,
  action: string,
  targetInfo: Record<string, unknown> = {}
) {
  const admin = createAdminClient();
  await admin.from("audit_logs").insert({
    actor_id: actorId,
    action,
    target_info: targetInfo,
  });
}