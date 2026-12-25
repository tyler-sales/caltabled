import { HttpError } from "./http";
import { readOwnerToken } from "./session";

const MINUTE = 60_000;
export const RATE_LIMITS = {
  matches: { max: 20, windowMs: MINUTE },
  events: { max: 240, windowMs: MINUTE },
  email: { max: 5, windowMs: 10 * MINUTE },
  corrections: { max: 10, windowMs: 10 * MINUTE },
  verify: { max: 20, windowMs: 10 * MINUTE },
} as const;
const MAX_KEYS = 2000;

type Hits = { times: number[]; windowMs: number };
const store = globalThis as typeof globalThis & { __btRateLimit?: Map<string, Hits> };
const hits = (): Map<string, Hits> => (store.__btRateLimit ??= new Map());
export const resetRateLimits = () => hits().clear();
export const rateLimitSize = () => hits().size;

/** Sliding window. Returns 0 when allowed, otherwise the seconds to wait. */
export function takeToken(key: string, max: number, windowMs: number, now = Date.now()): number {
  const map = hits();
  const times = (map.get(key)?.times ?? []).filter((t) => t > now - windowMs);
  map.delete(key); // re-added below, so the map stays ordered by last use
  if (map.size >= MAX_KEYS) {
    for (const [k, h] of map) if (h.times[h.times.length - 1] <= now - h.windowMs) map.delete(k);
    while (map.size >= MAX_KEYS) map.delete(map.keys().next().value!);
  }
  const blocked = times.length >= max;
  if (!blocked) times.push(now);
  map.set(key, { times, windowMs });
  return blocked ? Math.max(1, Math.ceil((times[0] + windowMs - now) / 1000)) : 0;
}

/** Counted per route and owner cookie. x-forwarded-for is easy to fake here, so visitors without a cookie share one bucket. */
export async function rateLimit(name: keyof typeof RATE_LIMITS): Promise<void> {
  const { max, windowMs } = RATE_LIMITS[name];
  const multiplier = Number(process.env.BT_RATE_LIMIT_MULTIPLIER);
  const wait = takeToken(`${name}:${(await readOwnerToken()) ?? "local"}`, max * (multiplier > 0 ? multiplier : 1), windowMs);
  if (wait) throw new HttpError(429, "That's a lot of requests. Please wait a moment and try again.", { "Retry-After": String(wait) });
}
