import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DocsClient from "./DocsClient";

export default async function DocsPage() {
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

  const { data: resources } = await supabase
    .from("resources")
    .select("id, title, category, drive_url, created_at")
    .order("created_at", { ascending: false });

  const canManage = ["owner", "co_founder", "lead"].includes(currentMember.role);

  return (
    <div className="w-full space-y-6">
      {/* <div>
        <p className="readout">Workspace</p>
        <h1 className="text-3xl font-semibold text-chalk mt-1">Docs & Drive</h1>
      </div> */}

      <DocsClient resources={resources ?? []} canManage={canManage} />
    </div>
  );
}