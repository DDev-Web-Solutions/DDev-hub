import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import MeetingsClient from "./MeetingsClient";

export default async function MeetingsPage() {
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

  const { data: meetings } = await supabase
    .from("meetings")
    .select("id, title, meet_url, notes_url, scheduled_at")
    .order("scheduled_at", { ascending: true });

  const canManage = ["owner", "co_founder", "lead"].includes(currentMember.role);

  return (
    <div className="w-full space-y-6">
      {/* <div>
        <p className="readout">Workspace</p>
        <h1 className="text-3xl font-semibold text-chalk mt-1">Meetings</h1>
      </div> */}

      <MeetingsClient meetings={meetings ?? []} canManage={canManage} />
    </div>
  );
}