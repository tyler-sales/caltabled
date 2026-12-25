"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDelete } from "@/components/confirm-delete";
import { errorText, send } from "@/lib/client/api";
import { forgetFinished } from "@/lib/client/quiz-store";

export function SignOut() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setBusy(true);
    setError(null);
    try {
      await send("POST", "/api/auth/signout");
      router.refresh();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }
  return (
    <div>
      <button type="button" onClick={signOut} disabled={busy} className="link link-row">
        {busy ? "Signing out" : "Sign out"}
      </button>
      {error && (
        <p role="alert" className="font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function DeleteAccount() {
  async function remove() {
    await send("DELETE", "/api/me");
    forgetFinished();
  }
  return (
    <ConfirmDelete
      title="Delete my email and everything saved"
      body="This removes your email address, every result listed here, the answers behind them and the messages in the local outbox. It also signs you out. You can't undo it."
      action="Delete everything"
      confirm="Yes, delete everything"
      onConfirm={remove}
      doneHref="/"
    />
  );
}
