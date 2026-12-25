import { z } from "zod";
import type { ResultView } from "@/lib/contracts";
import { matchClubs } from "@/lib/matching";
import type { Answers, Club, MatchOutcome } from "@/lib/types";
import { listPublishedClubs } from "./clubs";
import { asService } from "./db";
import { getViewer, type Viewer } from "./session";

type Row = { id: string; outcome: MatchOutcome; owner_hash: string; user_id: string | null; created_at: Date };
const isUuid = (id: string) => z.uuid().safeParse(id).success;
const owns = (row: Pick<Row, "owner_hash" | "user_id">, viewer: Viewer) =>
  (viewer.ownerHash !== null && row.owner_hash === viewer.ownerHash) || (viewer.userId !== null && row.user_id === viewer.userId);

/** Match and save. Sending the same attempt again updates it; null means the attempt belongs to someone else. */
export async function createResponse(input: { answers: Answers; attemptId: string; ownerHash: string; userId?: string | null }): Promise<{ id: string } | null> {
  const outcome = matchClubs(input.answers, await listPublishedClubs());
  return asService(async (tx) => {
    const { rows } = await tx.query<{ id: string }>(
      `insert into responses (attempt_id, answers, outcome, owner_hash, user_id) values ($1, $2, $3, $4, $5)
       on conflict (attempt_id) do update set answers = excluded.answers, outcome = excluded.outcome, user_id = coalesce(responses.user_id, excluded.user_id)
       where responses.owner_hash = excluded.owner_hash
       returning id`,
      [input.attemptId, input.answers, outcome, input.ownerHash, input.userId ?? null],
    );
    const saved = rows[0];
    if (!saved) return null;
    await tx.query("delete from recommendations where response_id = $1", [saved.id]);
    for (const m of outcome.matches) {
      await tx.query(
        "insert into recommendations (response_id, club_id, rank, is_wildcard, score) select $1, id, $3, $4, $5 from clubs where slug = $2",
        [saved.id, m.slug, m.rank, m.is_wildcard, m.score],
      );
    }
    return { id: saved.id };
  });
}

/** Drop clubs that are no longer published, and close the gap in the ranks. The wild card stays 4. */
function stillPublished(outcome: MatchOutcome, clubs: Map<string, Club>) {
  let rank = 0;
  return outcome.matches
    .filter((m) => clubs.has(m.slug))
    .sort((a, b) => a.rank - b.rank)
    .map((m) => (m.is_wildcard ? m : { ...m, rank: ++rank }));
}
const publishedBySlug = async () => new Map((await listPublishedClubs()).map((c) => [c.slug, c]));

/** Anyone with the link can view a result. The viewer defaults to whoever made this request. */
export async function getResult(id: string, viewer?: Viewer): Promise<ResultView | null> {
  if (!isUuid(id)) return null;
  viewer ??= await getViewer();
  const row = await asService(async (tx) => (await tx.query<Row>("select id, outcome, owner_hash, user_id, created_at from responses where id = $1", [id])).rows[0]);
  if (!row) return null;
  const clubs = await publishedBySlug();
  const matches = stillPublished(row.outcome, clubs);
  const { in_play, total, short, relax } = row.outcome;
  return {
    id: row.id, created_at: row.created_at.toISOString(), is_owner: owns(row, viewer),
    matches, in_play, total, short, relax,
    clubs: Object.fromEntries(matches.map((m) => [m.slug, clubs.get(m.slug)!])),
  };
}

export type Ownership = "owner" | "forbidden" | "not_found";
export async function checkOwner(id: string, viewer: Viewer): Promise<Ownership> {
  if (!isUuid(id)) return "not_found";
  const row = await asService(async (tx) => (await tx.query<Row>("select owner_hash, user_id from responses where id = $1", [id])).rows[0]);
  return !row ? "not_found" : owns(row, viewer) ? "owner" : "forbidden";
}
/** For pages: does the current visitor own this result? */
export const isOwner = async (id: string): Promise<boolean> => (await checkOwner(id, await getViewer())) === "owner";

export async function deleteResponse(id: string, viewer: Viewer): Promise<Ownership> {
  const access = await checkOwner(id, viewer);
  if (access === "owner") await asService((tx) => tx.query("delete from responses where id = $1", [id]));
  return access;
}

export type SavedResult = { id: string; created_at: string; clubs: (Pick<Club, "slug" | "name" | "sprite_path"> & { rank: number; is_wildcard: boolean })[] };
/** A signed-in person's results, newest first. */
export async function listMyResults(userId: string): Promise<SavedResult[]> {
  const rows = await asService(async (tx) => (await tx.query<Row>("select id, outcome, created_at from responses where user_id = $1 order by created_at desc", [userId])).rows);
  const clubs = await publishedBySlug();
  return rows.map((row) => ({
    id: row.id,
    created_at: row.created_at.toISOString(),
    clubs: stillPublished(row.outcome, clubs).map(({ slug, rank, is_wildcard }) => {
      const { name, sprite_path } = clubs.get(slug)!;
      return { slug, name, sprite_path, rank, is_wildcard };
    }),
  }));
}
