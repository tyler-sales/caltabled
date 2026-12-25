"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, errorText, send } from "@/lib/client/api";

/** Signs in only on a press. Mail scanners open links, and opening this one mustn't use it up. */
export function VerifyForm({ token: initial }: { token: string | null }) {
  const router = useRouter();
  const [token] = useState(initial); // outlives the address, which is cleaned below
  const [state, setState] = useState<"idle" | "busy" | "dead">(token ? "idle" : "dead");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Keep the token out of history, screenshots and copied links.
    if (window.location.search) window.history.replaceState(null, "", "/auth/verify");
  }, []);

  async function confirm() {
    if (state !== "idle") return;
    setState("busy");
    setError(null);
    try {
      await send("POST", "/api/auth/verify", { token });
      router.replace("/saved");
      router.refresh();
    } catch (e) {
      setError(errorText(e));
      // A refused token won't work on a second try. A lost connection or a wait might.
      setState(e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 429 ? "dead" : "idle");
    }
  }

  if (state === "dead") {
    return (
      <>
        <h1 className="text-3xl font-semibold tracking-tight">This link doesn&apos;t work</h1>
        <p className="mt-3" role={error ? "alert" : undefined}>
          {token ? "It may have expired or been used already. Links work once, for 15 minutes." : "The sign-in part of the address is missing. Open the full link from the message."}
        </p>
        <p className="mt-3">To get a new one, open your results and email them to yourself again.</p>
        <Link href="/" className="btn btn-quiet mt-6">
          Go to the start page
        </Link>
      </>
    );
  }
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Sign in to caltabled</h1>
      <p className="mt-3">Press the button to sign in on this browser and see your saved results.</p>
      <button type="button" onClick={confirm} disabled={state === "busy"} className="btn mt-6">
        {state === "busy" ? "Signing in" : "Sign in"}
      </button>
      {error && (
        <p role="alert" className="mt-3 font-medium text-danger">
          {error}
        </p>
      )}
    </>
  );
}
