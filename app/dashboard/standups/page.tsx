import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import StandupsClient from "./StandupsClient";

export default async function StandupsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) redirect("/login");

  const { data: currentMember } = await supabase
    .from("team_members")
    .select("id")
    .eq("email", user.email)
    .eq("is_active", true)
    .single();

  if (!currentMember) redirect("/login");

  const todayDate = new Date().toISOString().split("T")[0];

  const { data: standups } = await supabase
    .from("daily_standups")
    .select(
      "id, member_id, standup_date, yesterday, today, blockers, created_at, member:team_members!daily_standups_member_id_fkey(full_name, department, role)"
    )
    .order("standup_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(40);

  const myTodayStandup =
    (standups ?? []).find(
      (s: any) => s.member_id === currentMember.id && s.standup_date === todayDate
    ) ?? null;

  return (
    <div className="w-full space-y-6">
      {/* <div>
        <p className="readout">Workspace</p>
        <h1 className="text-3xl font-semibold text-chalk mt-1">
          Daily Standups
        </h1>
      </div> */}

      <StandupsClient
        standups={(standups ?? []) as any}
        myTodayStandup={myTodayStandup as any}
      />
    </div>
  );
}