import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AnnouncementsClient from "./AnnouncementsClient";

export default async function AnnouncementsPage() {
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

  const { data: announcements } = await supabase
    .from("announcements")
    .select(
      "id, title, body, target_tags, is_pinned, created_at, author:team_members!announcements_created_by_fkey(full_name)"
    )
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false });

  const canPost = ["owner", "co_founder", "lead"].includes(currentMember.role);

  return (
    <div className="w-full space-y-6">
      {/* <div>
        <p className="readout">Broadcast</p>
        <h1 className="text-3xl font-semibold text-chalk mt-1">Announcements</h1>
      </div> */}

      <AnnouncementsClient
        announcements={(announcements ?? []) as any}
        canPost={canPost}
      />
    </div>
  );
}