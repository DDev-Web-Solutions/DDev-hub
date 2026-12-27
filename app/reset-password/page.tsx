"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    const supabase = createClient();

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user?.email) {
      router.push("/login");
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password,
    });

    if (updateError) {
      setError(updateError.message);
      setLoading(false);
      return;
    }

    await supabase
      .from("team_members")
      .update({ must_change_password: false })
      .eq("email", userData.user.email);

    router.push("/dashboard");
    router.refresh();
  };

  return (
    <main className="min-h-screen bg-ink graph-paper flex items-center justify-center p-4">
      <div className="panel w-full max-w-md p-8 space-y-6">
        <div className="space-y-2">
          <p className="readout text-volt-ink">First-Time Setup</p>
          <h1 className="text-2xl font-semibold text-chalk">
            Set your new password
          </h1>
          <p className="text-sm text-mute">
            Please replace your temporary password before entering DDev Hub.
          </p>
        </div>

        <form onSubmit={handleReset} className="space-y-4">
          <input
            type="password"
            required
            placeholder="New password (min 8 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
          />
          <input
            type="password"
            required
            placeholder="Confirm new password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
          />
          {error && <p className="text-xs text-alert">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-lg bg-volt text-ink font-medium text-sm hover:opacity-90 transition cursor-pointer disabled:opacity-50"
          >
            {loading ? "Updating..." : "Save Password & Continue"}
          </button>
        </form>
      </div>
    </main>
  );
}