import { z } from "zod";
import { answersSchema, type Club, type MatchOutcome } from "./types";

/** HTTP contract. Errors are always { error: string } with a 4xx/5xx status; 429 adds Retry-After. */

// POST /api/matches -> 201 { id }
export const createMatchBody = z.strictObject({ answers: answersSchema, attempt_id: z.uuid() });
// GET /api/results/[id] -> 200 ResultView | 404. DELETE -> 204 (owner cookie or signed-in owner) | 403 | 404
export type ResultView = MatchOutcome & {
  id: string;
  created_at: string;
  clubs: Record<string, Club>; // keyed by slug, published clubs only
  is_owner: boolean;
};
// GET /api/clubs/[slug] -> 200 Club | 404
// POST /api/events -> 204
export const EVENT_TYPES = ["quiz_start", "question_reached", "quiz_finish", "club_click"] as const;
export const eventBody = z.strictObject({
  type: z.enum(EVENT_TYPES),
  attempt_id: z.uuid(),
  response_id: z.uuid().optional(),
  club_slug: z.string().max(80).optional(),
  question_id: z.string().max(40).optional(),
});
// POST /api/results/[id]/email -> 202 (owner only). Localhost: the message goes to the local outbox, never the internet.
export const emailBody = z.strictObject({ email: z.email().max(254) });
// GET /auth/verify?token=... renders a confirm button; POST /api/auth/verify { token } -> 204, sets session, single use, 15 min.
export const verifyBody = z.strictObject({ token: z.string().min(20).max(200) });
// POST /api/auth/signout -> 204
// DELETE /api/me -> 204, removes the signed-in person's email, sessions and saved results
// POST /api/corrections -> 201
export const correctionBody = z.strictObject({ club_slug: z.string().max(80), message: z.string().trim().min(5).max(1000) });
// Owner tools, only when BT_LOCAL_ADMIN=1, otherwise 404. Writes data/clubs/<slug>.json.
// POST /api/admin/clubs/[slug] -> 200 ClubFile
export const reviewBody = z.strictObject({ status: z.enum(["pending", "approved", "rejected"]) });
