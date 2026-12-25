import type { Answers, Club, Match, MatchOutcome } from "@/lib/types";
import { explainNotes, explainReasons, type UsedTraits } from "./explain";
import { findRelaxations, passesFilters } from "./filter";
import { pickClubs } from "./pick";
import { scoreClub, type Scored } from "./score";

export { countInPlay, passesFilters } from "./filter";

/** Top 3 plus a wild card means fewer than this many clubs can't fill a result. */
const ENOUGH = 4;

export function matchClubs(answers: Answers, clubs: Club[]): MatchOutcome {
  const passing = clubs.filter((club) => passesFilters(answers, club)).map((club) => scoreClub(answers, club));
  const { top, wildcard } = pickClubs(answers, passing);

  const used: UsedTraits = new Map();
  const toMatch = (scored: Scored, rank: number, isWildcard: boolean): Match => ({
    slug: scored.club.slug,
    rank,
    is_wildcard: isWildcard,
    score: Math.round(scored.total),
    reasons: explainReasons(answers, scored, isWildcard, used),
    notes: explainNotes(answers, scored.club),
  });
  const matches = top.map((scored, i) => toMatch(scored, i + 1, false));
  // Clubs outside the student's interests fill the top 3 first, so a wild card always lands at rank 4.
  if (wildcard) matches.push(toMatch(wildcard, matches.length + 1, true));

  const short = passing.length < ENOUGH;
  return { matches, in_play: passing.length, total: clubs.length, short, relax: short ? findRelaxations(answers, clubs) : [] };
}
