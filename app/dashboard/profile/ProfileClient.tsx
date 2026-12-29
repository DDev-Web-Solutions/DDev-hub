"use client";

import { useState } from "react";
import { Upload, ShieldCheck, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import PasswordInput from "@/components/PasswordInput";
import PasswordChecklist from "@/components/PasswordChecklist";
import { isPasswordStrong, validatePasswordPolicy } from "@/lib/passwordPolicy";
import { updateProfile, saveAvatarUrl, markPasswordChanged } from "./actions";

type ProfileMember = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  department: string;
  team?: string | null;
  phone: string | null;
  personal_email: string | null;
  avatar_url: string | null;
  password_changed_at: string;
  availability_status: string;
  leave_return_date: string | null;
};

async function compressToWebP(file: File, size = 400): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  // Center-crop square
  const minSide = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - minSide) / 2;
  const sy = (bitmap.height - minSide) / 2;
  ctx.drawImage(bitmap, sx, sy, minSide, minSide, 0, 0, size, size);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("WebP conversion failed")),
      "image/webp",
      0.85
    );
  });
}

export default function ProfileClient({
  member,
  daysLeft,
}: {
  member: ProfileMember;
  daysLeft: number;
}) {
  const [avatarUrl, setAvatarUrl] = useState(member.avatar_url);
  const [uploading, setUploading] = useState(false);
  // const [availability, setAvailability] = useState(member.availability_status);
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);

    try {
      const webpBlob = await compressToWebP(file, 400);
      if (webpBlob.size > 512 * 1024) {
        toast.error("Compressed image is still over 500 KB.");
        setUploading(false);
        return;
      }

      const supabase = createClient();
      const filePath = `${member.id}.webp`;
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, webpBlob, {
          contentType: "image/webp",
          upsert: true,
        });

      if (uploadError) throw uploadError;

      const { data: pub } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);
      const cacheBustedUrl = `${pub.publicUrl}?v=${Date.now()}`;

      const res = await saveAvatarUrl(cacheBustedUrl);
      if (res?.error) throw new Error(res.error);

      setAvatarUrl(cacheBustedUrl);
      toast.success("Avatar updated (WebP compressed).");
    } catch (err: any) {
      toast.error(err.message || "Avatar upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async (formData: FormData) => {
    setSavingProfile(true);
    const res = await updateProfile(formData);
    setSavingProfile(false);
    if (res?.error) {
      toast.error(res.error);
    } else {
      toast.success("Profile updated.");
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();

    const policyError = validatePasswordPolicy(newPassword);
    if (policyError) {
      toast.error(policyError);
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setSavingPw(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) {
      toast.error(error.message);
      setSavingPw(false);
      return;
    }

    const res = await markPasswordChanged();
    setSavingPw(false);

    if (res?.error) {
      toast.error(res.error);
    } else {
      toast.success("Password updated! Your 45-day cycle has been reset.");
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  return (
    <div className="space-y-6">
      {/* Avatar & Locked Identity */}
      <div className="panel p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={member.full_name}
              className="w-16 h-16 rounded-full object-cover border border-line"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-volt-wash text-volt-ink flex items-center justify-center text-lg font-semibold">
              {member.full_name.slice(0, 2).toUpperCase()}
            </div>
          )}

          <div>
            <h2 className="text-xl font-semibold text-chalk">
              {member.full_name}
            </h2>
            <p className="text-xs text-mute font-mono">{member.email}</p>
            <div className="flex flex-wrap items-center gap-2 mt-1.5">
              <span className="readout px-2 py-0.5 rounded bg-volt-wash text-volt-ink">
                {member.role.replace("_", " ")}
              </span>
              <span className="readout px-2 py-0.5 rounded bg-raised text-mute">
                {member.department}
              </span>
              {member.team && (
                <span className="readout px-2 py-0.5 rounded bg-raised text-mute">
                  {member.team.replaceAll("_", " ")}
                </span>
              )}
            </div>
          </div>
        </div>

        <label className="px-4 py-2 rounded-lg bg-raised border border-line text-xs text-chalk hover:border-volt transition cursor-pointer inline-flex items-center gap-2 self-start sm:self-center">
          <Upload className="w-3.5 h-3.5 text-volt-ink" />
          {uploading ? "Compressing..." : "Upload Photo (WebP)"}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleAvatarChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>

      {/* Contact & Availability (Read-only org fields + editable phone/personal email) */}
      <form action={handleSaveProfile} className="panel p-6 space-y-5">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-volt-ink" />
            <h3 className="text-lg font-medium text-chalk">
              Contact & Availability
            </h3>
          </div>
          <p className="text-xs text-mute mt-1">
            Name, work email, department, and team are locked by administration.
            You can update your phone number and personal email.
          </p>
        </div>

        {/* Locked fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="readout block">Full Name</label>
            <input
              type="text"
              value={member.full_name}
              readOnly
              disabled
              className="w-full px-3 py-2 rounded-lg bg-raised/60 border border-line text-sm text-mute cursor-not-allowed"
            />
          </div>

          <div className="space-y-1.5">
            <label className="readout block">Work Email</label>
            <input
              type="email"
              value={member.email}
              readOnly
              disabled
              className="w-full px-3 py-2 rounded-lg bg-raised/60 border border-line text-sm text-mute font-mono cursor-not-allowed"
            />
          </div>

          <div className="space-y-1.5">
            <label className="readout block">Department</label>
            <input
              type="text"
              value={member.department}
              readOnly
              disabled
              className="w-full px-3 py-2 rounded-lg bg-raised/60 border border-line text-sm text-mute cursor-not-allowed"
            />
          </div>

          <div className="space-y-1.5">
            <label className="readout block">Team</label>
            <input
              type="text"
              value={
                member.team ? member.team.replaceAll("_", " ") : "Unassigned"
              }
              readOnly
              disabled
              className="w-full px-3 py-2 rounded-lg bg-raised/60 border border-line text-sm text-mute cursor-not-allowed"
            />
          </div>
        </div>

        {/* Editable fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-line">
          <div className="space-y-1.5">
            <label className="readout block">Phone Number</label>
            <input
              name="phone"
              defaultValue={member.phone ?? ""}
              placeholder="+91 98765 43210"
              className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
            />
          </div>

          <div className="space-y-1.5">
            <label className="readout block">Personal Email</label>
            <input
              name="personal_email"
              type="email"
              defaultValue={member.personal_email ?? ""}
              placeholder="you@gmail.com"
              className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
            />
          </div>

          {/* Availability Status (commented out for now)
          <div className="space-y-1.5">
            <label className="readout block">Availability Status</label>
            <select
              name="availability_status"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
            >
              <option value="available">Available</option>
              <option value="busy">Busy / Deep Work</option>
              <option value="on_leave">On Leave</option>
            </select>
          </div>

          {availability === "on_leave" && (
            <div className="space-y-1.5">
              <label className="readout block">Return Date</label>
              <input
                name="leave_return_date"
                type="date"
                defaultValue={member.leave_return_date ?? ""}
                className="w-full px-3 py-2 rounded-lg bg-raised border border-line text-sm text-chalk focus:outline-none focus:border-volt"
              />
            </div>
          )}
          */}
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="px-4 py-2 rounded-lg bg-volt text-ink font-medium text-sm hover:opacity-90 transition cursor-pointer disabled:opacity-50"
        >
          {savingProfile ? "Saving..." : "Save Profile"}
        </button>
      </form>

      {/* Security & 45-Day Password Policy */}
      <form onSubmit={handlePasswordChange} className="panel p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-volt-ink" />
            <h3 className="text-lg font-medium text-chalk">Password Security</h3>
          </div>
          <span
            className={`readout px-2.5 py-1 rounded ${
              daysLeft <= 7
                ? "bg-alert/15 text-alert"
                : "bg-volt-wash text-volt-ink"
            }`}
          >
            Expires in {daysLeft} {daysLeft === 1 ? "day" : "days"}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="readout block">New Password</label>
            <PasswordInput
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 8 characters"
              autoComplete="new-password"
            />
          </div>

          <div className="space-y-1.5">
            <label className="readout block">Confirm Password</label>
            <PasswordInput
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              autoComplete="new-password"
            />
          </div>
        </div>

        <PasswordChecklist password={newPassword} />

        <button
          type="submit"
          disabled={
            savingPw ||
            !isPasswordStrong(newPassword) ||
            newPassword !== confirmPassword
          }
          className="px-4 py-2 rounded-lg bg-raised border border-line text-chalk font-medium text-sm hover:border-volt transition cursor-pointer disabled:opacity-50"
        >
          {savingPw ? "Updating..." : "Reset Password"}
        </button>
      </form>
    </div>
  );
}