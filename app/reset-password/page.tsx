"use client";

import { useState } from "react";
import PasswordInput from "@/components/PasswordInput";
import { completePasswordReset } from "./actions";

export default function ResetPasswordPage() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (formData: FormData) => {
    setError("");
    setLoading(true);

    const res = await completePasswordReset(formData);
    if (res?.error) {
      setError(res.error);
      setLoading(false);
    }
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

        <form action={handleSubmit} className="space-y-4">
          <PasswordInput
            name="password"
            required
            minLength={8}
            placeholder="New password (min 8 chars)"
            autoComplete="new-password"
            className="py-2.5"
          />
          <PasswordInput
            name="confirm"
            required
            minLength={8}
            placeholder="Confirm new password"
            autoComplete="new-password"
            className="py-2.5"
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