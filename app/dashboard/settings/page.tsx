"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button, Notice, PageHeader } from "@/components/ui";

type Account = { email: string };

async function responseError(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as { detail?: unknown; error?: unknown } | null;
  if (typeof body?.detail === "string") return body.detail;
  if (typeof body?.error === "string") return body.error;
  return `Request failed with status ${response.status}.`;
}

export default function SettingsPage() {
  const [email, setEmail] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/backend/api/owner/account", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(await responseError(response));
        const account = (await response.json()) as Account;
        setEmail(account.email);
      })
      .catch((cause: Error) => setError(cause.message))
      .finally(() => setLoading(false));
  }, []);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (!currentPassword) {
      setError("Enter your current password to confirm these changes.");
      return;
    }
    if (!newEmail.trim() && !newPassword) {
      setError("Enter a new email address or password.");
      return;
    }
    if (newPassword && newPassword !== confirmation) {
      setError("The new passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/backend/api/owner/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          ...(newEmail.trim() ? { email: newEmail.trim() } : {}),
          ...(newPassword ? { newPassword } : {}),
        }),
      });
      if (!response.ok) throw new Error(await responseError(response));
      const account = (await response.json()) as Account;
      setEmail(account.email);
      setNewEmail("");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmation("");
      setNotice("Your account settings have been updated.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update your account.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader title="Login & security" description="Update the email and password used to sign in to your owner dashboard." />
      {error && <Notice>{error}</Notice>}
      {notice && <p role="status" className="rounded-xl bg-ivory px-4 py-3 text-sm text-ink">{notice}</p>}

      {loading ? (
        <p className="text-muted">Loading account settings...</p>
      ) : (
        <form onSubmit={save} className="max-w-xl space-y-5 rounded-2xl border border-line bg-paper p-6">
          <label className="block text-sm">
            <span className="mb-1.5 block font-medium">Current email</span>
            <input
              type="email"
              value={email}
              readOnly
              className="w-full rounded-xl border border-line bg-ivory px-4 py-3 text-muted"
            />
          </label>

          <label className="block text-sm">
            <span className="mb-1.5 block font-medium">New email</span>
            <input
              type="email"
              autoComplete="email"
              value={newEmail}
              onChange={(event) => setNewEmail(event.target.value)}
              className="w-full rounded-xl border border-line bg-ivory px-4 py-3 outline-none focus:border-gold"
            />
          </label>

          <label className="block text-sm">
            <span className="mb-1.5 block font-medium">Current password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className="w-full rounded-xl border border-line bg-ivory px-4 py-3 outline-none focus:border-gold"
            />
          </label>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium">New password</span>
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className="w-full rounded-xl border border-line bg-ivory px-4 py-3 outline-none focus:border-gold"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium">Confirm new password</span>
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                className="w-full rounded-xl border border-line bg-ivory px-4 py-3 outline-none focus:border-gold"
              />
            </label>
          </div>
          <p className="text-xs text-muted">Passwords must be at least 8 characters in development and 12 in production.</p>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save account settings"}
          </Button>
        </form>
      )}
    </div>
  );
}
