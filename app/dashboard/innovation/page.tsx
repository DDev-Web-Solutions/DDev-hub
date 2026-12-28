import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import InnovationClient from "./InnovationClient";

export default async function InnovationPage() {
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

  const { data: ideas } = await supabase
    .from("innovations")
    .select(
      "id, title, problem, idea, tags, status, created_at, author:team_members!innovations_created_by_fkey(full_name, department)"
    )
    .order("created_at", { ascending: false });

  const canReview = ["owner", "co_founder", "lead"].includes(currentMember.role);
  const canDelete = ["owner", "co_founder"].includes(currentMember.role);

  return (
    <div className="w-full space-y-6">
      {/* <div>
        <p className="readout">R&D Hub</p>
        <h1 className="text-3xl font-semibold text-chalk mt-1">
          Innovation Lane
        </h1>
        <p className="text-sm text-mute mt-1">
          Open to everyone—pitch new features, fixes, or out-of-the-box ideas.
        </p>
      </div> */}

      <InnovationClient
        ideas={(ideas ?? []) as any}
        canReview={canReview}
        canDelete={canDelete}
      />
    </div>
  );
}