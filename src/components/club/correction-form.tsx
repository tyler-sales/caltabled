"use client";

import { useState } from "react";
import { errorText, send } from "@/lib/client/api";

export function CorrectionForm({ slug }: { slug: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "busy") return;
    const message = String(new FormData(event.currentTarget).get("message")).trim();
    if (message.length < 5) return setError("Write a few words about what's wrong, then send it.");
    setError(null);
    setState("busy");
    try {
      await send("POST", "/api/corrections", { club_slug: slug, message });
      setState("done");
    } catch (e) {
      setError(errorText(e));
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <p role="status" className="mt-4 rounded-xl bg-surface px-4 py-3">
        Thanks. Your note is saved for the site owner to check. Nothing on this page changes until they do.
      </p>
    );
  }
  return (
    <form onSubmit={onSubmit} className="mt-4">
      <label htmlFor="correction" className="font-medium">
        What&apos;s wrong, and how do you know?
      </label>
      <textarea id="correction" name="message" rows={4} required maxLength={1000} className="field mt-1.5 resize-y" aria-describedby="correction-help" />
      <p id="correction-help" className="mt-1.5 text-sm text-ink-2">
        A link to the right information helps. Leave out names and contact details.
      </p>
      {error && (
        <p role="alert" className="mt-2 font-medium text-danger">
          {error}
        </p>
      )}
      <button type="submit" disabled={state === "busy"} className="btn btn-quiet mt-4">
        {state === "busy" ? "Sending" : "Send correction"}
      </button>
    </form>
  );
}
