import { connection } from "next/server";
import type { z } from "zod";

const MAX_BODY = 16 * 1024;

export class HttpError extends Error {
  constructor(readonly status: number, message: string, readonly headers?: Record<string, string>) { super(message); }
}
export const notFound = (what = "Not found") => new HttpError(404, what);
export const noContent = () => new Response(null, { status: 204 });
export const json = (data: unknown, status = 200, headers?: Record<string, string>) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });

const LOOPBACK = new Set(["127.0.0.1", "localhost", "[::1]"]);
const configuredOrigin = () => { try { return new URL(process.env.BT_ORIGIN!).origin; } catch { return null; } };
const requestHost = (req: Request) => {
  try { return new URL(`http://${req.headers.get("host") ?? new URL(req.url).host}`); } catch { return null; }
};

/** Where emailed links point. The Host header is only believed when it is this machine. */
export function linkOrigin(req: Request): string {
  const host = requestHost(req);
  if (host && (host.hostname === "127.0.0.1" || host.hostname === "localhost")) return host.origin;
  return configuredOrigin() ?? "http://127.0.0.1:3000";
}

/** Stop other websites from acting through the visitor's browser. */
function rejectCrossOrigin(req: Request) {
  const refuse = () => new HttpError(403, "This request came from another site.");
  const host = requestHost(req);
  const configured = configuredOrigin();
  // An outside domain can be pointed at 127.0.0.1, so a matching Origin alone isn't enough.
  if (!host || !(LOOPBACK.has(host.hostname) || host.host === (configured && new URL(configured).host))) throw refuse();
  const origin = req.headers.get("origin");
  if (origin === null) return;
  let from: string;
  try { from = new URL(origin).host; } catch { throw refuse(); } // includes "null"
  if (from !== host.host) throw refuse();
}

/** Wraps a route handler: always dynamic, same-origin writes, and errors as { error } without internals. */
export function route<P = object>(handler: (req: Request, params: P) => Promise<Response>) {
  return async (req: Request, ctx: { params: Promise<P> }): Promise<Response> => {
    await connection(); // outside the try: Next uses its own error here while building
    try {
      if (req.method !== "GET" && req.method !== "HEAD") rejectCrossOrigin(req);
      return await handler(req, await ctx.params);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status, e.headers);
      // Only the stack: database errors also carry query parameters, which can hold an email.
      console.error(`[api] ${req.method} failed:`, e instanceof Error ? e.stack : "unknown error");
      return json({ error: "Something went wrong. Please try again." }, 500);
    }
  };
}

async function readText(req: Request): Promise<string> {
  const tooBig = () => new HttpError(413, "That request is too large.");
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) throw tooBig();
  if (!req.body) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = req.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) {
      await reader.cancel();
      throw tooBig();
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function readBody<T extends z.ZodType>(req: Request, schema: T): Promise<z.output<T>> {
  const text = await readText(req);
  let data: unknown;
  try {
    // Postgres can't store NUL characters or broken surrogate pairs, so clean every string.
    data = JSON.parse(text, (_, v) => (typeof v === "string" ? v.replaceAll("\0", "").toWellFormed() : v));
  } catch {
    throw new HttpError(400, "The request body isn't valid JSON.");
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path.join(".");
    throw new HttpError(400, field ? `Check this field: ${field}` : "The request is missing something or has extra fields.");
  }
  return parsed.data;
}
