import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, vi } from "vitest";
import type { Answers, ClubFile } from "@/lib/types";

/** Stand-in for the browser's cookie jar. */
export const jar = new Map<string, string>();
export const cookieOptions = new Map<string, Record<string, unknown>>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name: string, value: string, options: Record<string, unknown>) => { jar.set(name, value); cookieOptions.set(name, options); },
    delete: (name: string) => jar.delete(name),
  }),
}));
vi.mock("next/server", () => ({ connection: async () => {} }));

const root = mkdtempSync(path.join(tmpdir(), "bt-server-"));
export const clubsDir = path.join(root, "clubs");
export const testClubsDir = path.join(root, "test-clubs");
export const outboxDir = path.join(root, "outbox");
cpSync("data/test-clubs", testClubsDir, { recursive: true });
cpSync("data/test-clubs", clubsDir, { recursive: true, filter: (f) => !f.endsWith(".json") }); // empty folder

Object.assign(process.env, {
  BT_DATA_DIR: "memory://", BT_CLUBS_DIR: clubsDir, BT_TEST_CLUBS_DIR: testClubsDir, BT_OUTBOX_DIR: outboxDir,
});
for (const name of ["BT_TEST_CLUBS", "BT_LOCAL_ADMIN", "BT_ORIGIN", "BT_RATE_LIMIT_MULTIPLIER"]) delete process.env[name];

const { closeDb } = await import("@/server/db");
const { syncClubs } = await import("@/server/clubs");
const { resetRateLimits } = await import("@/server/rate-limit");
beforeEach(() => { jar.clear(); resetRateLimits(); });
afterAll(async () => {
  await closeDb();
  rmSync(root, { recursive: true, force: true });
});
export const resync = () => syncClubs(true);

const template: ClubFile = JSON.parse(readFileSync("data/test-clubs/test-rubber-duck-coders.json", "utf8"));
export const review = (status: ClubFile["review"]["status"]): ClubFile["review"] => ({ status, reviewed_at: null, notes: "" });
export function writeClub(slug: string, over: Partial<ClubFile> = {}) {
  const club: ClubFile = {
    ...template, slug, name: `Real ${slug}`, is_test: false, source_urls: ["https://example.org/about"], verified_at: "2026-12-01", review: review("approved"), ...over,
  };
  writeFileSync(path.join(clubsDir, `${slug}.json`), JSON.stringify(club));
}
export const removeClub = (slug: string) => rmSync(path.join(clubsDir, `${slug}.json`), { force: true });

export const answers: Answers = {
  interests: ["software"], formats: ["build_projects"], size: "any", hours: "over_10", applications: "yes", gathering: "small_hangouts",
  room: "scrappy", structure: "either", role: "learn", experience: "either", goals: ["skills", "friends"], year: "first", major: "eecs_cs",
};

type Init = { method?: string; body?: unknown; raw?: string; headers?: Record<string, string> };
export const request = (url: string, { method = "POST", body, raw, headers }: Init = {}) =>
  new Request(`http://127.0.0.1:3000${url}`, {
    method, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)), headers: { host: "127.0.0.1:3000", origin: "http://127.0.0.1:3000", ...headers },
  });
export const params = <P>(p: P) => ({ params: Promise.resolve(p) });
export const none = params({});
