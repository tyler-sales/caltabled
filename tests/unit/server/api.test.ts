import { randomUUID } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ResultView } from "@/lib/contracts";
import type { MatchOutcome } from "@/lib/types";
import { answers, clubsDir, cookieOptions, jar, none, outboxDir, params, removeClub, request, resync, review, writeClub } from "./helpers";
import { POST as adminPost } from "@/app/api/admin/clubs/[slug]/route";
import { POST as signout } from "@/app/api/auth/signout/route";
import { POST as verify } from "@/app/api/auth/verify/route";
import { GET as getClub } from "@/app/api/clubs/[slug]/route";
import { POST as correct } from "@/app/api/corrections/route";
import { POST as postEvent } from "@/app/api/events/route";
import { POST as postMatch } from "@/app/api/matches/route";
import { DELETE as deleteMe } from "@/app/api/me/route";
import { POST as emailResult } from "@/app/api/results/[id]/email/route";
import { DELETE as deleteResult, GET as readResult } from "@/app/api/results/[id]/route";
import { asService } from "@/server/db";
import { listMyResults } from "@/server/results";
import { getSessionUser, hashToken } from "@/server/session";
import { getStats, listCorrections } from "@/server/stats";

// Matching has its own tests; here every published club simply matches in order.
vi.mock("@/lib/matching", () => ({
  matchClubs: (_: unknown, clubs: { slug: string }[]): MatchOutcome => ({
    matches: clubs.slice(0, 4).map((c, i) => ({ slug: c.slug, rank: i + 1, is_wildcard: i === 3, score: 90 - i, reasons: [], notes: [] })),
    in_play: clubs.length, total: clubs.length, short: false, relax: [],
  }),
}));
beforeEach(() => void vi.spyOn(console, "log").mockImplementation(() => {}));
afterEach(() => vi.restoreAllMocks());

const take = (attempt_id: string = randomUUID(), over = {}) => postMatch(request("/api/matches", { body: { answers: { ...answers, ...over }, attempt_id } }), none);
const newResult = async (attempt?: string) => {
  const res = await take(attempt);
  expect(res.status).toBe(201);
  return ((await res.json()) as { id: string }).id;
};
const view = async (id: string) => (await (await readResult(request(`/api/results/${id}`, { method: "GET" }), params({ id }))).json()) as ResultView;
const remove = (id: string) => deleteResult(request(`/api/results/${id}`, { method: "DELETE" }), params({ id }));
const mail = (id: string, email: string, headers = {}) => emailResult(request(`/api/results/${id}/email`, { body: { email }, headers }), params({ id }));
const lastMail = () => readFileSync(path.join(outboxDir, readdirSync(outboxDir).filter((f) => f.endsWith(".txt")).sort().at(-1)!), "utf8");
const lastToken = () => /token=(\S+)/.exec(lastMail())![1];
const confirm = (token: string) => verify(request("/api/auth/verify", { body: { token } }), none);
const event = (body: object) => postEvent(request("/api/events", { body }), none);
const forgetBrowser = () => jar.clear();

describe("results", () => {
  it("saves a result and shows it to anyone with the link", async () => {
    const id = await newResult();
    expect(cookieOptions.get("bt_owner")).toMatchObject({ httpOnly: true, sameSite: "lax" });
    const mine = await view(id);
    expect(mine).toMatchObject({ id, is_owner: true });
    expect(mine.matches).toHaveLength(4);
    expect(Object.keys(mine.clubs).sort()).toEqual(mine.matches.map((m) => m.slug).sort());

    const owner = jar.get("bt_owner")!;
    forgetBrowser();
    const theirs = await view(id);
    expect(theirs.is_owner).toBe(false);
    expect(JSON.stringify(theirs)).not.toMatch(/owner_hash|user_id|email|answers/);
    const { rows } = await asService((tx) => tx.query<{ owner_hash: string }>("select owner_hash from responses where id = $1", [id]));
    expect(rows[0].owner_hash).toBe(hashToken(owner));
  });

  it("updates the same attempt for the same browser and refuses another", async () => {
    const attempt = randomUUID();
    const id = await newResult(attempt);
    expect(await (await take(attempt, { year: "grad" })).json()).toEqual({ id });
    const { rows } = await asService((tx) => tx.query<{ year: string; n: number }>(
      "select answers->>'year' as year, (select count(*)::int from recommendations where response_id = r.id) as n from responses r where attempt_id = $1", [attempt]));
    expect(rows).toEqual([{ year: "grad", n: 4 }]);
    forgetBrowser();
    expect((await take(attempt)).status).toBe(409);
    expect(jar.size).toBe(0);
  });

  it("drops a club that is unpublished later", async () => {
    writeClub("aaa-club", { name: "AAA" });
    await resync();
    const id = await newResult();
    expect((await view(id)).matches[0].slug).toBe("aaa-club");
    removeClub("aaa-club");
    await resync();
    const after = await view(id);
    expect(after.matches.map((m) => m.rank)).toEqual([1, 2, 4]);
    expect(after.clubs["aaa-club"]).toBeUndefined();
  });

  it("lets only the owner delete", async () => {
    const id = await newResult();
    const cookie = jar.get("bt_owner")!;
    forgetBrowser();
    expect((await remove(id)).status).toBe(403);
    jar.set("bt_owner", cookie);
    expect((await remove(id)).status).toBe(204);
    expect((await remove(id)).status).toBe(404);
    expect((await remove("not-a-uuid")).status).toBe(404);
    expect((await readResult(request("/x", { method: "GET" }), params({ id: "' or 1=1" }))).status).toBe(404);
  });
});

describe("magic link", () => {
  it("signs in once, attaches the result, and hides who owns it", async () => {
    const id = await newResult();
    const res = await mail(id, "Student@Example.com");
    expect(res.status).toBe(202);
    const token = lastToken();
    expect(lastMail()).toContain("http://127.0.0.1:3000/auth/verify?token=");
    expect(vi.mocked(console.log).mock.calls.flat().join()).not.toContain(token);
    const { rows } = await asService((tx) => tx.query<{ token_hash: string }>("select token_hash from login_tokens"));
    expect(rows.some((r) => r.token_hash === hashToken(token)) && !rows.some((r) => r.token_hash === token)).toBe(true);

    forgetBrowser(); // opened in another browser
    expect((await confirm(token)).status).toBe(204);
    expect(cookieOptions.get("bt_session")).toMatchObject({ httpOnly: true, sameSite: "lax", maxAge: 30 * 86_400 });
    const user = (await getSessionUser())!;
    expect(user.email).toBe("student@example.com");
    expect((await listMyResults(user.id)).map((r) => r.id)).toEqual([id]);
    expect((await view(id)).is_owner).toBe(true);
    expect((await confirm(token)).status).toBe(400);

    // A known and an unknown address get the same answer.
    const again = await mail(id, "student@example.com");
    expect([again.status, await again.text()]).toEqual([202, await (await mail(id, "nobody@example.com")).text()]);

    const session = jar.get("bt_session")!;
    expect((await signout(request("/api/auth/signout"), none)).status).toBe(204);
    jar.set("bt_session", session);
    expect(await getSessionUser()).toBeNull();
  });

  it("uses up a token only once when two requests race", async () => {
    await mail(await newResult(), "race@example.com");
    const token = lastToken();
    const statuses = (await Promise.all([confirm(token), confirm(token)])).map((r) => r.status);
    expect(statuses.sort()).toEqual([204, 400]);
  });

  it("expires after 15 minutes", async () => {
    await mail(await newResult(), "late@example.com");
    const token = lastToken();
    const minutes = async () => (await asService((tx) => tx.query<{ m: number }>("select extract(epoch from expires_at - now())::float8 / 60 as m from login_tokens where token_hash = $1", [hashToken(token)]))).rows[0].m;
    expect(await minutes()).toBeGreaterThan(14);
    expect(await minutes()).toBeLessThanOrEqual(15);
    await asService((tx) => tx.query("update login_tokens set expires_at = now() - interval '1 second' where token_hash = $1", [hashToken(token)]));
    expect((await confirm(token)).status).toBe(400);
    expect(await getSessionUser()).toBeNull();
  });

  it("only emails for the owner, and only links to this machine", async () => {
    const id = await newResult();
    await mail(id, "host@example.com", { host: "localhost:4000", origin: "http://localhost:4000" });
    expect(lastMail()).toContain("http://localhost:4000/auth/verify?");
    forgetBrowser();
    expect((await mail(id, "x@example.com")).status).toBe(403);
    expect((await mail(randomUUID(), "x@example.com")).status).toBe(404);
  });

  it("removes everything about a person", async () => {
    const id = await newResult();
    await mail(id, "gone@example.com");
    await confirm(lastToken());
    await mail(id, "gone@example.com"); // a second, unused link
    const before = readdirSync(outboxDir).length;
    expect((await deleteMe(request("/api/me", { method: "DELETE" }), none)).status).toBe(204);
    expect(jar.has("bt_session")).toBe(false);
    expect((await remove(id)).status).toBe(404);
    expect(readdirSync(outboxDir).length).toBe(before - 4);
    const { rows } = await asService((tx) => tx.query("select email from profiles where email like 'gone%' union all select email from login_tokens where email like 'gone%'"));
    expect(rows).toEqual([]);
    expect((await deleteMe(request("/api/me", { method: "DELETE" }), none)).status).toBe(401);
  });
});

describe("requests", () => {
  const post = (init: Parameters<typeof request>[1]) => postMatch(request("/api/matches", init), none);
  const good = () => ({ answers, attempt_id: randomUUID() });

  it("rejects bad bodies", async () => {
    expect((await post({ raw: "{ nope" })).status).toBe(400);
    expect((await post({})).status).toBe(400);
    expect((await post({ body: { ...good(), extra: 1 } })).status).toBe(400);
    expect((await post({ body: { ...good(), attempt_id: "1" } })).status).toBe(400);
    expect((await post({ body: { ...good(), answers: { ...answers, goals: ["career"] } } })).status).toBe(400);
    expect((await post({ raw: `{"a":"${"x".repeat(17_000)}"}` })).status).toBe(413);
    expect((await post({ body: { ...good(), answers: { ...answers, wish: "a\0b\ud800" } } })).status).toBe(201);
  });

  it("rejects other sites", async () => {
    expect((await post({ body: good(), headers: { origin: "https://evil.example" } })).status).toBe(403);
    expect((await post({ body: good(), headers: { origin: "null" } })).status).toBe(403);
    expect((await post({ body: good(), headers: { origin: "http://127.0.0.1:9999" } })).status).toBe(403);
    // A domain pointed at 127.0.0.1 has matching Host and Origin headers.
    expect((await post({ body: good(), headers: { host: "evil.example:3000", origin: "http://evil.example:3000" } })).status).toBe(403);
  });

  it("slows down floods", async () => {
    const id = await newResult();
    for (let i = 0; i < 5; i++) expect((await mail(id, "flood@example.com")).status).toBe(202);
    const res = await mail(id, "flood@example.com");
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("retry-after"))).toBeGreaterThan(0);
  });

  it("hides internal errors", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { route } = await import("@/server/http");
    const res = await route(async () => { throw new Error("secret detail"); })(request("/x"), none);
    expect([res.status, await res.text()]).toEqual([500, expect.not.stringContaining("secret")]);
  });
});

describe("clubs, corrections and admin", () => {
  it("serves published clubs only", async () => {
    const get = (slug: string) => getClub(request("/x", { method: "GET" }), params({ slug }));
    expect((await get("test-toaster-robotics")).status).toBe(200);
    expect((await get("nope")).status).toBe(404);
    expect((await get("bad\0slug")).status).toBe(404);
  });

  it("saves corrections for the owner page", async () => {
    const send = (club_slug: string) => correct(request("/api/corrections", { body: { club_slug, message: "The hours are wrong" } }), none);
    expect((await send("test-toaster-robotics")).status).toBe(201);
    expect((await send("nope")).status).toBe(404);
    expect(await listCorrections()).toMatchObject([{ club_slug: "test-toaster-robotics", message: "The hours are wrong" }]);
  });

  it("only exists for the local owner", async () => {
    writeClub("to-review", { review: review("pending") });
    const send = (slug: string) => adminPost(request("/x", { body: { status: "rejected" } }), params({ slug }));
    expect((await send("to-review")).status).toBe(404);
    process.env.BT_LOCAL_ADMIN = "1";
    expect(await (await send("to-review")).json()).toMatchObject({ review: { status: "rejected" } });
    expect((await send("../to-review")).status).toBe(404);
    expect(existsSync(path.join(clubsDir, "to-review.json"))).toBe(true);
    delete process.env.BT_LOCAL_ADMIN;
  });
});

describe("events", () => {
  it("counts attempts, ignores unknown ids, and measures clicks", async () => {
    await asService((tx) => tx.query("delete from events"));
    expect((await getStats()).click_share).toBeNull();
    const [a, b] = [randomUUID(), randomUUID()];
    const id = await newResult(a);
    for (const attempt_id of [a, a, b]) await event({ type: "quiz_start", attempt_id });
    await event({ type: "question_reached", attempt_id: a, question_id: "interests" });
    await event({ type: "question_reached", attempt_id: a, question_id: "me@example.com" });
    for (const attempt_id of [a, b]) await event({ type: "quiz_finish", attempt_id });
    // The owner comes back later with a new attempt id; the click still counts for their quiz.
    await event({ type: "club_click", attempt_id: randomUUID(), response_id: id, club_slug: "test-toaster-robotics" });
    expect(await getStats()).toMatchObject({ quiz_start: 2, quiz_finish: 2, club_click: 1, finishers_with_click: 1, click_share: 0.5 });
    expect((await getStats()).questions[0]).toEqual({ question_id: "interests", reached: 1 });

    const unknown = await event({ type: "club_click", attempt_id: b, response_id: randomUUID(), club_slug: "nope" });
    expect(unknown.status).toBe(204);
    const { rows } = await asService((tx) => tx.query("select club_id, response_id, question_id from events order by id desc limit 1"));
    expect(rows).toEqual([{ club_id: null, response_id: null, question_id: null }]);
    expect((await asService((tx) => tx.query("select 1 from events where question_id like '%@%'"))).rows).toEqual([]);
  });

  it("doesn't credit the owner for a friend's click", async () => {
    await asService((tx) => tx.query("delete from events"));
    const a = randomUUID();
    const id = await newResult(a);
    await event({ type: "quiz_finish", attempt_id: a });
    forgetBrowser();
    await event({ type: "club_click", attempt_id: randomUUID(), response_id: id });
    expect((await getStats()).finishers_with_click).toBe(0);
  });
});
