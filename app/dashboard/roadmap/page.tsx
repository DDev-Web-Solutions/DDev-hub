import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import RoadmapClient from "./RoadmapClient";

export default async function RoadmapPage() {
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

  const [{ data: items }, { data: members }] = await Promise.all([
    supabase
      .from("roadmap_items")
      .select(
        "id, project, phase, title, description, status, order_index, assignee_id, due_date, assignee:team_members!roadmap_items_assignee_id_fkey(id, full_name, team)"
      )
      .order("order_index", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("team_members")
      .select("id, full_name, role, team")
      .eq("is_active", true)
      .order("full_name", { ascending: true }),
  ]);

  return (
    <div className="w-full space-y-6">
      <RoadmapClient
        items={(items ?? []) as any}
        members={members ?? []}
        currentMember={currentMember}
      />
    </div>
  );
}