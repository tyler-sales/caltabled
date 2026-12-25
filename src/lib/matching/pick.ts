import { DIVERSITY_MARGIN } from "@/config/weights";
import type { Answers } from "@/lib/types";
import { sharesInterest } from "./filter";
import { byTotal, byWildFit, type Scored } from "./score";

const TOP = 3;
const mainInterest = (scored: Scored) => scored.club.interests[0];

/** Chooses the top 3 and the wild card from clubs that already passed the filters. */
export function pickClubs(answers: Answers, passing: Scored[]): { top: Scored[]; wildcard: Scored | null } {
  const sharing = passing.filter((s) => sharesInterest(answers, s.club)).sort(byTotal);
  const outside = passing.filter((s) => !sharesInterest(answers, s.club)).sort(byTotal);

  // Clubs outside the student's interests only fill gaps.
  const pool = sharing.length >= TOP ? sharing : [...sharing, ...outside];
  const top = pool.slice(0, TOP);

  if (top.length === TOP && top.every((s) => mainInterest(s) === mainInterest(top[0]))) {
    const swap = pool
      .slice(TOP)
      .find((s) => mainInterest(s) !== mainInterest(top[0]) && top[TOP - 1].total - s.total <= DIVERSITY_MARGIN);
    if (swap) top[TOP - 1] = swap;
  }

  const wildcard = outside.filter((s) => !top.includes(s)).sort(byWildFit)[0] ?? null;
  return { top, wildcard };
}
