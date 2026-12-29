"use client";

import { useState } from "react";
import { toast } from "sonner";
import PasswordInput from "@/components/PasswordInput";
import PasswordChecklist from "@/components/PasswordChecklist";
import { isPasswordStrong, validatePasswordPolicy } from "@/lib/passwordPolicy";
import { completePasswordReset } from "./actions";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const policyValid = isPasswordStrong(password);
  const matches = password.length > 0 && password === confirm;

  const handleSubmit = async (formData: FormData) => {
    const policyError = validatePasswordPolicy(password);
    if (policyError) {
      toast.error(policyError);
      return;
    }

    if (password !== confirm) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);
    const res = await completePasswordReset(formData);
    if (res?.error) {
      toast.error(res.error);
      setLoading(false);
      return;
    }

    toast.success("Password updated! Entering DDev Hub...");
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
          <div className="space-y-2">
            <PasswordInput
              name="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password (min 8 chars)"
              autoComplete="new-password"
              className="py-2.5"
            />
            <PasswordChecklist password={password} />
          </div>

          <PasswordInput
            name="confirm"
            required
            minLength={8}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Confirm new password"
            autoComplete="new-password"
            className="py-2.5"
          />

          <button
            type="submit"
            disabled={loading || !policyValid || !matches}
            className="w-full py-3 px-4 rounded-lg bg-volt text-ink font-medium text-sm hover:opacity-90 transition cursor-pointer disabled:opacity-50"
          >
            {loading ? "Updating..." : "Save Password & Continue"}
          </button>
        </form>
      </div>
    </main>
  );
}