"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { ConfirmDelete } from "@/components/confirm-delete";
import { QUIZ } from "@/config/quiz";
import { errorText, send } from "@/lib/client/api";
import { forgetFinished, readFinished, reopenAnswers, startOver } from "@/lib/client/quiz-store";

export function EmailResults({ responseId }: { responseId: string }) {
  const id = useId();
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "busy") return;
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setError(null);
    setState("busy");
    try {
      await send("POST", `/api/results/${responseId}/email`, { email });
      setState("done");
    } catch (e) {
      setError(errorText(e));
      setState("idle");
    }
  }

  return (
    <section aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="text-xl font-semibold">
        Email me my results
      </h2>
      <p id={`${id}-help`} className="mt-2 text-ink-2">
        This is a local build, so nothing gets sent. The message is saved to the <code className="text-[0.9em]">.data/outbox</code> folder on this computer. Its link signs you in and
        keeps these results under Saved.
      </p>
      {state === "done" ? (
        <p role="status" className="mt-4 rounded-xl bg-surface px-4 py-3">
          Your message is in <code className="text-[0.9em]">.data/outbox</code>. Open the newest file there and follow the link within 15 minutes.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-4">
          <label htmlFor={`${id}-email`} className="font-medium">
            Email address
          </label>
          <div className="mt-1.5 flex flex-col gap-3 sm:flex-row">
            <input id={`${id}-email`} name="email" type="email" autoComplete="email" required maxLength={254} aria-describedby={`${id}-help`} className="field" />
            <button type="submit" disabled={state === "busy"} className="btn btn-quiet flex-none">
              {state === "busy" ? "Saving" : "Save to outbox"}
            </button>
          </div>
          {error && (
            <p role="alert" className="mt-2 font-medium text-danger">
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  );
}

export function DeleteAnswers({ responseId }: { responseId: string }) {
  async function remove() {
    await send("DELETE", `/api/results/${responseId}`);
    if (readFinished(responseId)) forgetFinished();
  }
  return (
    <ConfirmDelete
      title="Delete my answers"
      body="This removes your answers and these matches from this computer. Anonymous question counts stay. You can't undo it."
      action="Delete my answers"
      confirm="Yes, delete them"
      onConfirm={remove}
      doneHref="/"
    />
  );
}

export function Retake({ responseId, isOwner }: { responseId: string; isOwner: boolean }) {
  const router = useRouter();
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <button
        type="button"
        onClick={() => {
          startOver();
          router.push("/quiz");
        }}
        className="btn btn-quiet"
      >
        {isOwner ? "Retake the quiz" : "Take the quiz yourself"}
      </button>
      {isOwner && (
        <button
          type="button"
          onClick={() => {
            if (!reopenAnswers(responseId)) startOver();
            router.push(`/quiz?q=${QUIZ[0].id}`);
          }}
          className="link link-row"
        >
          Change some answers
        </button>
      )}
    </div>
  );
}
