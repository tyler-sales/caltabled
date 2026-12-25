import type { z } from "zod";
import { QUIZ } from "@/config/quiz";
import type { eventBody } from "@/lib/contracts";
import type { QuestionId } from "@/lib/types";
import { getPublishedClub } from "./clubs";
import { asService } from "./db";
import type { Viewer } from "./session";

/**
 * Anonymous counts only. Unknown ids are stored as null.
 * When the result's owner clicks, the click counts toward their original attempt; a friend with the link keeps their own.
 */
export async function recordEvent(event: z.output<typeof eventBody>, viewer: Viewer): Promise<void> {
  const question = QUIZ.find((q) => q.id === event.question_id)?.id ?? null; // free text could hold personal data
  await asService((tx) => tx.query(
    `insert into events (type, attempt_id, response_id, club_id, question_id) values ($1,
       coalesce((select attempt_id from responses where id = $3::uuid and (owner_hash = $5::text or user_id = $6::uuid)), $2::uuid),
       (select id from responses where id = $3::uuid), (select id from clubs where slug = $4::text), $7)`,
    [event.type, event.attempt_id, event.response_id ?? null, event.club_slug ?? null, viewer.ownerHash, viewer.userId, question],
  ));
}

export type Stats = {
  quiz_start: number; // distinct attempts
  quiz_finish: number; // distinct attempts
  club_click: number; // all clicks
  questions: { question_id: QuestionId; reached: number }[]; // distinct attempts, in quiz order
  finishers_with_click: number;
  click_share: number | null; // success metric, 0-1; null until someone finishes
};

export async function getStats(): Promise<Stats> {
  const { totals, reached } = await asService(async (tx) => ({
    totals: (await tx.query<{ starts: number; finishes: number; clicks: number; clicked: number }>(`
      select count(distinct attempt_id) filter (where type = 'quiz_start')::int as starts,
        count(distinct attempt_id) filter (where type = 'quiz_finish')::int as finishes,
        count(*) filter (where type = 'club_click')::int as clicks,
        count(distinct attempt_id) filter (where type = 'quiz_finish' and attempt_id in (select attempt_id from events where type = 'club_click'))::int as clicked
      from events`)).rows[0],
    reached: (await tx.query<{ question_id: string; n: number }>(
      "select question_id, count(distinct attempt_id)::int as n from events where type = 'question_reached' and question_id is not null group by question_id",
    )).rows,
  }));
  const byId = new Map(reached.map((r) => [r.question_id, r.n]));
  return {
    quiz_start: totals.starts, quiz_finish: totals.finishes, club_click: totals.clicks,
    questions: QUIZ.map((q) => ({ question_id: q.id, reached: byId.get(q.id) ?? 0 })),
    finishers_with_click: totals.clicked,
    click_share: totals.finishes ? totals.clicked / totals.finishes : null,
  };
}

/** False if the club isn't published. */
export async function addCorrection(slug: string, message: string): Promise<boolean> {
  const club = await getPublishedClub(slug);
  if (!club) return false;
  await asService((tx) => tx.query("insert into corrections (club_id, message) values ($1, $2)", [club.id, message]));
  return true;
}

export type Correction = { id: number; club_slug: string; club_name: string; message: string; created_at: string };
/** Newest first, for the owner page. */
export async function listCorrections(): Promise<Correction[]> {
  const rows = await asService(async (tx) => (await tx.query<Omit<Correction, "created_at"> & { created_at: Date }>(
    `select x.id::int as id, c.slug as club_slug, c.name as club_name, x.message, x.created_at
     from corrections x join clubs c on c.id = x.club_id order by x.created_at desc, x.id desc limit 500`,
  )).rows);
  return rows.map((r) => ({ ...r, created_at: r.created_at.toISOString() }));
}
