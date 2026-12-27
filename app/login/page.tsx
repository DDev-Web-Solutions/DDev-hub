"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail.endsWith(".ddev@gmail.com")) {
      setError("Only .ddev@gmail.com accounts are allowed.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  };

  return (
    <main className="min-h-screen bg-ink graph-paper flex items-center justify-center p-4">
      <div className="panel w-full max-w-md p-8 space-y-6">
        <div className="space-y-2">
          <p className="readout">DDev Web Solutions</p>
          <h1 className="text-3xl font-semibold tracking-tight text-chalk">
            DDev Hub
          </h1>
          <p className="text-sm text-mute">
            Sign in using your <span className="text-chalk">.ddev@gmail.com</span> account.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label className="readout block">Work Email</label>
            <input
              type="email"
              required
              placeholder="name.ddev@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
            />
          </div>

          <div className="space-y-1.5">
            <label className="readout block">Password</label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
            />
          </div>

          {error && <p className="text-xs text-alert">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-lg bg-volt text-ink font-medium text-sm hover:opacity-90 transition cursor-pointer disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}