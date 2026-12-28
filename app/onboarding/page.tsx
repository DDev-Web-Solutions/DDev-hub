import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SignOutButton from "@/components/SignOutButton";
import OnboardingClient from "./OnboardingClient";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) redirect("/login");

  const { data: member } = await supabase
    .from("team_members")
    .select("id, full_name, is_new_joiner, onboarding_completed")
    .eq("email", user.email)
    .eq("is_active", true)
    .single();

  if (!member) redirect("/login");
  if (!member.is_new_joiner || member.onboarding_completed) {
    redirect("/dashboard");
  }

  const { data: items } = await supabase
    .from("onboarding_items")
    .select("id, title, description, is_completed")
    .eq("member_id", member.id)
    .order("sort_order", { ascending: true });

  return (
    <main className="min-h-screen bg-ink graph-paper flex items-center justify-center p-4">
      <div className="panel w-full max-w-xl p-8 space-y-6">
        <div className="space-y-2">
          <p className="readout text-volt-ink">Welcome to DDev Hub</p>
          <h1 className="text-2xl font-semibold text-chalk">
            Complete your onboarding, {member.full_name}
          </h1>
          <p className="text-sm text-mute">
            Finish all formalities below to automatically unlock your dashboard access.
          </p>
        </div>

        {!items?.length ? (
          <p className="text-sm text-mute">
            No onboarding steps assigned yet. Contact an Owner or Co-founder.
          </p>
        ) : (
          <OnboardingClient items={items} />
        )}

        <div className="pt-2 border-t border-line">
          <SignOutButton />
        </div>
      </div>
    </main>
  );
}