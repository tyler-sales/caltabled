import { describe, expect, it } from "vitest";
import { countInPlay, matchClubs, passesFilters } from "@/lib/matching";
import { answersSchema, GATHERINGS, ROOMS, type Answers, type Match, type MatchOutcome } from "@/lib/types";
import { bySlug, CLUBS, randomAnswers, seeded, shuffle } from "./fixtures";

const random = seeded(20260101);
const STUDENTS = Array.from({ length: 4000 }, () => randomAnswers(random));
const RESULTS = STUDENTS.map((answers) => ({ answers, outcome: matchClubs(answers, CLUBS) }));
const shares = (answers: Answers, match: Match) => bySlug(match.slug).interests.some((i) => answers.interests.includes(i));

/** Collects failures first, so 4000 students don't mean 100,000 slow assertions. */
function everyResult(check: (answers: Answers, outcome: MatchOutcome) => boolean) {
  expect(RESULTS.filter(({ answers, outcome }) => !check(answers, outcome)).slice(0, 2)).toEqual([]);
}

describe("over a seeded sample of students", () => {
  it("samples valid answers", () => {
    expect(STUDENTS.every((answers) => answersSchema.safeParse(answers).success)).toBe(true);
  });

  it("never returns a club the filters removed", () => {
    everyResult((answers, { matches }) => matches.every((m) => passesFilters(answers, bySlug(m.slug))));
  });

  it("returns unique clubs with ranks 1, 2, 3 and so on", () => {
    everyResult((_, { matches }) => matches.every((m, i) => m.rank === i + 1) && new Set(matches.map((m) => m.slug)).size === matches.length);
  });

  it("keeps scores between 0 and 100", () => {
    everyResult((_, { matches }) => matches.every((m) => Number.isInteger(m.score) && m.score >= 0 && m.score <= 100));
  });

  it("has at most one wild card, at rank 4, sharing no interest", () => {
    everyResult((answers, { matches }) =>
      matches.every((m) => m.is_wildcard === (m.rank === 4)) && matches.filter((m) => m.is_wildcard).every((m) => !shares(answers, m)));
  });

  it("fills the top 3 from chosen interests whenever three such clubs pass", () => {
    everyResult((answers, { matches }) => {
      const available = countInPlay(answers, CLUBS);
      const inside = matches.filter((m) => !m.is_wildcard && shares(answers, m)).length;
      return inside === Math.min(3, available);
    });
  });

  it("counts clubs the same way the live counter does", () => {
    everyResult((answers, { in_play, total, short, relax }) => {
      const partial: Partial<Answers> = { size: answers.size, hours: answers.hours, applications: answers.applications };
      return in_play === countInPlay(partial, CLUBS) && total === CLUBS.length && short === in_play < 4 && (short || relax.length === 0);
    });
  });

  it("explains each match with 2 or 3 different, clean sentences", () => {
    everyResult((_, { matches }) =>
      matches.every(({ reasons, notes }) => {
        const lines = [...reasons, ...notes];
        return (
          reasons.length >= 2 && reasons.length <= 3 && new Set(lines).size === lines.length &&
          lines.every((line) => /^[A-Z].{15,}\.$/.test(line) && !/null|undefined|NaN|Infinity|[_!\u2013\u2014]/.test(line)) &&
          reasons.filter((line) => line.includes("Our read")).length <= 1
        );
      }));
  });

  it("says so whenever a club is outside the chosen interests", () => {
    everyResult((answers, { matches }) => matches.every((m) => shares(answers, m) !== /outside/.test(m.reasons[0])));
  });

  it("gives the same result whatever order clubs and picks arrive in", () => {
    const order = seeded(7);
    const changed = RESULTS.filter(({ answers, outcome }) => {
      const again = matchClubs({ ...answers }, shuffle(CLUBS, order));
      const picks = matchClubs({ ...answers, interests: [...answers.interests].reverse() }, CLUBS);
      return JSON.stringify(again) !== JSON.stringify(outcome) || JSON.stringify(picks.matches.map((m) => m.slug)) !== JSON.stringify(outcome.matches.map((m) => m.slug));
    });
    expect(changed).toEqual([]);
  });

  it("ignores the wish", () => {
    everyResult((answers, outcome) => JSON.stringify(matchClubs({ ...answers, wish: "robots, design, everything" }, CLUBS)) === JSON.stringify(outcome));
  });
});

describe("size and vibe steer the result", () => {
  const ranking = (answers: Answers) => matchClubs(answers, CLUBS).matches.map((m) => m.slug).join();
  /** Share of students whose ranking changes under at least one other answer. */
  const steered = (variants: (answers: Answers) => Answers[]) =>
    STUDENTS.slice(0, 1000).filter((answers) => variants(answers).some((variant) => ranking(variant) !== ranking(answers))).length / 1000;

  it("size changes the ranking for most students", () => {
    expect(steered((a) => (["small", "medium", "large"] as const).map((size) => ({ ...a, size })))).toBeGreaterThan(0.5);
  });

  it("room and gathering change the ranking for most students", () => {
    expect(steered((a) => ROOMS.map((room) => ({ ...a, room })))).toBeGreaterThan(0.5);
    expect(steered((a) => GATHERINGS.map((gathering) => ({ ...a, gathering })))).toBeGreaterThan(0.5);
  });
});
