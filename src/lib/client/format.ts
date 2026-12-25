import { QUIZ } from "@/config/quiz";
import type { Club, QuestionId, SizeBand } from "@/lib/types";

export const NOT_LISTED = "Not listed";

/** The quiz's own wording for a value, so clubs and questions use the same names. */
export const optionLabel = (question: QuestionId, value: string): string =>
  QUIZ.find((q) => q.id === question)?.options?.find((o) => o.value === value)?.label ?? value;

const SIZE_TEXT: Record<SizeBand, string> = { small: "Small, under 30 active members", medium: "Medium, 30 to 80 active members", large: "Large, over 80 active members" };

export function sizeText({ size_band, size_note }: Pick<Club, "size_band" | "size_note">): string | null {
  if (size_band === null) return size_note;
  return size_note === null ? SIZE_TEXT[size_band] : `${SIZE_TEXT[size_band]}. ${size_note}`;
}

export function hoursText({ hours_min: min, hours_max: max }: Pick<Club, "hours_min" | "hours_max">): string | null {
  const unit = (n: number) => (n === 1 ? "hour a week" : "hours a week");
  if (min === null) return max === null ? null : `Up to ${max} ${unit(max)}`;
  if (max === null) return min === 0 ? "No weekly minimum" : `At least ${min} ${unit(min)}`;
  if (min === max) return `${min} ${unit(min)}`;
  return min === 0 ? `Up to ${max} ${unit(max)}` : `${min} to ${max} ${unit(max)}`;
}

export function applicationText({ requires_application }: Pick<Club, "requires_application">): string | null {
  if (requires_application === null) return null;
  return requires_application ? "Yes, you apply to join" : "No application, open to join";
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "2026-12-03" or a timestamp to "December 3, 2026". Plain dates are read as UTC so the day never shifts. */
export function dateText(value: string): string {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  return new Date(value).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: dateOnly ? "UTC" : undefined });
}

/** "https://www.example.org/join/" to "example.org/join". */
export function urlText(url: string): string {
  try {
    const { hostname, pathname } = new URL(url);
    return hostname.replace(/^www\./, "") + pathname.replace(/\/$/, "");
  } catch {
    return url;
  }
}
