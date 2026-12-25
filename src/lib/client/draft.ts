import { QUIZ, type QuizQuestion } from "@/config/quiz";
import type { Answers, QuestionId } from "@/lib/types";

/** Answers in progress. Multi-choice picks may still be under their minimum. */
export type DraftAnswers = Partial<Answers>;
export type Draft = {
  v: 1;
  attempt_id: string;
  answers: DraftAnswers;
  at: QuestionId;
  reached: QuestionId[];
};
/** Kept after a result is made, so "change an answer" can bring the answers back. */
export type Finished = { v: 1; response_id: string; attempt_id: string; answers: DraftAnswers };

export const DRAFT_KEY = "caltabled.draft.v1";
export const FINISHED_KEY = "caltabled.finished.v1";
export const WISH_MAX = 500;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isQuestionId = (value: unknown): value is QuestionId => QUIZ.some((q) => q.id === value);

function cleanAnswer(q: QuizQuestion, value: unknown): string | string[] | undefined {
  if (q.kind === "text") return typeof value === "string" && value !== "" ? value.slice(0, WISH_MAX) : undefined;
  const allowed = new Set(q.options?.map((o) => o.value));
  if (q.kind === "single") return typeof value === "string" && allowed.has(value) ? value : undefined;
  if (!Array.isArray(value)) return undefined;
  const picks = [...new Set(value)].filter((v): v is string => typeof v === "string" && allowed.has(v)).slice(0, q.max);
  return picks.length > 0 ? picks : undefined;
}

/** Drops anything the current quiz wouldn't accept, so old or damaged saves can't break a screen. */
export function cleanAnswers(raw: unknown): DraftAnswers {
  if (!isRecord(raw)) return {};
  return Object.fromEntries(QUIZ.map((q) => [q.id, cleanAnswer(q, raw[q.id])]).filter(([, value]) => value !== undefined)) as DraftAnswers;
}

function parseJson(raw: string | null): Record<string, unknown> | null {
  try {
    const value: unknown = raw === null ? null : JSON.parse(raw);
    return isRecord(value) && value.v === 1 ? value : null;
  } catch {
    return null;
  }
}

export function parseDraft(raw: string | null): Draft | null {
  const value = parseJson(raw);
  if (!value || typeof value.attempt_id !== "string" || !UUID.test(value.attempt_id)) return null;
  return {
    v: 1,
    attempt_id: value.attempt_id,
    answers: cleanAnswers(value.answers),
    at: isQuestionId(value.at) ? value.at : QUIZ[0].id,
    reached: Array.isArray(value.reached) ? [...new Set(value.reached.filter(isQuestionId))] : [],
  };
}

export function parseFinished(raw: string | null): Finished | null {
  const value = parseJson(raw);
  if (!value || typeof value.response_id !== "string" || typeof value.attempt_id !== "string" || !UUID.test(value.attempt_id)) return null;
  return { v: 1, response_id: value.response_id, attempt_id: value.attempt_id, answers: cleanAnswers(value.answers) };
}

export function isAnswered(q: QuizQuestion, answers: DraftAnswers): boolean {
  if (q.optional) return true;
  const value = answers[q.id];
  if (Array.isArray(value)) return value.length >= (q.min ?? 1) && value.length <= (q.max ?? Infinity);
  return value !== undefined;
}

/** The furthest question someone can open: the first unanswered one, or the last. */
export function furthestIndex(answers: DraftAnswers): number {
  const gap = QUIZ.findIndex((q) => !isAnswered(q, answers));
  return gap === -1 ? QUIZ.length - 1 : gap;
}

export const isComplete = (answers: DraftAnswers) => QUIZ.every((q) => isAnswered(q, answers));

/** Why a multi-choice pick can't go forward yet, or null when it can. */
export function pickProblem(q: QuizQuestion, answers: DraftAnswers): string | null {
  if (isAnswered(q, answers)) return null;
  const value = answers[q.id];
  const count = Array.isArray(value) ? value.length : 0;
  const min = q.min ?? 1;
  if (count === 0) return min === 1 ? "Pick at least one to continue." : `Pick ${min} to continue.`;
  return `Pick ${min - count} more to continue.`;
}
