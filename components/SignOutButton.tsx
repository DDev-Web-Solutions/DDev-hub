"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function SignOutButton() {
  const router = useRouter();

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <button
      onClick={handleSignOut}
      className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-raised border border-line text-xs text-mute hover:text-alert hover:border-alert/40 transition cursor-pointer"
    >
      <LogOut className="w-3.5 h-3.5" />
      Sign Out
    </button>
  );
}