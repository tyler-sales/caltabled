"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { errorText } from "@/lib/client/api";

type ConfirmProps = { title: string; body: string; action: string; confirm: string; onConfirm: () => Promise<void>; doneHref: string };

/** Two steps in place: the first button only asks. */
export function ConfirmDelete({ title, body, action, confirm, onConfirm, doneHref }: ConfirmProps) {
  const router = useRouter();
  const id = useId();
  const [state, setState] = useState<"idle" | "asking" | "busy">("idle");
  const [error, setError] = useState<string | null>(null);
  const opener = useRef<HTMLButtonElement>(null);

  async function run() {
    setError(null);
    setState("busy");
    try {
      await onConfirm();
      router.replace(doneHref);
      router.refresh();
    } catch (e) {
      setError(errorText(e));
      setState("asking");
    }
  }

  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-xl font-semibold">
        {title}
      </h2>
      <p className="mt-2 text-ink-2">{body}</p>
      <div className="mt-4">
        {state === "idle" ? (
          <button ref={opener} type="button" onClick={() => setState("asking")} className="btn btn-danger">
            {action}
          </button>
        ) : (
          <div role="group" aria-label="Are you sure?" className="flex flex-wrap items-center gap-3">
            <p className="w-full font-medium">Are you sure?</p>
            <button type="button" autoFocus onClick={run} disabled={state === "busy"} className="btn btn-danger">
              {state === "busy" ? "Deleting" : confirm}
            </button>
            <button
              type="button"
              onClick={() => {
                setState("idle");
                setError(null);
                requestAnimationFrame(() => opener.current?.focus());
              }}
              disabled={state === "busy"}
              className="btn btn-quiet"
            >
              Keep them
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-2 font-medium text-danger">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
