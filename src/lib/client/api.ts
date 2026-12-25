import type { z } from "zod";
import type { eventBody } from "@/lib/contracts";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number, // 0 when the request never got an answer
  ) {
    super(message);
  }
}

const OFFLINE = "We couldn't reach the site. Check that it's still running, then try again.";

function waitText(response: Response): string {
  const seconds = Number(response.headers.get("retry-after"));
  if (!Number.isFinite(seconds) || seconds <= 0) return "Too many tries in a row. Wait a minute, then try again.";
  if (seconds < 60) return `Too many tries in a row. Try again in ${Math.ceil(seconds)} seconds.`;
  const minutes = Math.ceil(seconds / 60);
  return `Too many tries in a row. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`;
}

/** Sends JSON and returns the parsed body, or null for an empty one. Throws ApiError with a message fit to show. */
export async function send<T = null>(method: "POST" | "DELETE", url: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new ApiError(OFFLINE, 0);
  }
  const data: unknown = await response.json().catch(() => null);
  if (response.ok) return data as T;
  if (response.status === 429) throw new ApiError(waitText(response), 429);
  const message = typeof data === "object" && data !== null && "error" in data && typeof data.error === "string" ? data.error : "Something went wrong on our side. Try again.";
  throw new ApiError(message, response.status);
}

export const errorText = (error: unknown) => (error instanceof ApiError ? error.message : "Something went wrong. Try again.");

/** Fire and forget. A lost event never gets in someone's way. */
export function track(event: z.infer<typeof eventBody>) {
  void fetch("/api/events", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(event),
    keepalive: true,
  }).catch(() => {});
}
