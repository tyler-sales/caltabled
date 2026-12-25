import { describe, expect, it } from "vitest";
import { QUIZ } from "@/config/quiz";
import { accentSet, contrast, INTEREST_ACCENT } from "@/lib/client/accent";
import { cleanAnswers, furthestIndex, isComplete, parseDraft, parseFinished, pickProblem } from "@/lib/client/draft";
import { hoursText, sizeText } from "@/lib/client/format";

const id = "3f0c1a52-8f4e-4a53-9d5b-0a4b7a5f9f10";
const complete = {
  interests: ["software"], size: "any", hours: "up_to_6", applications: "some", formats: ["workshops"], room: "scrappy", gathering: "big_events",
  structure: "either", role: "learn", experience: "either", goals: ["career", "friends"], year: "first", major: "undeclared",
};

describe("accents", () => {
  const all = [...QUIZ.map((q) => q.accent), ...Object.values(INTEREST_ACCENT)];
  it.each([...new Set(all)])("%s passes AA on its backgrounds in both themes", (hex) => {
    const set = accentSet(hex);
    expect(contrast(set.light, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(set.light, set.lightTint)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(set.dark, set.darkTint)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(set.dark, "#111114")).toBeGreaterThanOrEqual(4.5);
  });
});

describe("saved progress", () => {
  it.each([null, "", "{", "[]", "3", '{"v":2}', '{"v":1,"attempt_id":"nope"}'])("ignores %s", (raw) => {
    expect(parseDraft(raw)).toBeNull();
    expect(parseFinished(raw)).toBeNull();
  });
  it("keeps valid answers and drops the rest", () => {
    const raw = JSON.stringify({ v: 1, attempt_id: id, at: "gone", reached: ["size", "gone", "size"], answers: { interests: ["software", "software", "old"], size: "huge", hours: "up_to_3", extra: 1 } });
    expect(parseDraft(raw)).toEqual({ v: 1, attempt_id: id, at: "interests", reached: ["size"], answers: { interests: ["software"], hours: "up_to_3" } });
  });
  it("trims picks over the maximum", () => {
    expect(cleanAnswers({ goals: ["career", "friends", "skills"] }).goals).toEqual(["career", "friends"]);
  });
});

describe("moving through the quiz", () => {
  it("stops at the first gap", () => {
    expect(furthestIndex({})).toBe(0);
    expect(furthestIndex(cleanAnswers({ interests: ["software"], hours: "up_to_3" }))).toBe(1);
    expect(furthestIndex(cleanAnswers(complete))).toBe(QUIZ.length - 1);
    expect(isComplete(cleanAnswers(complete))).toBe(true);
    expect(isComplete(cleanAnswers({ ...complete, goals: ["career"] }))).toBe(false);
  });
  it("says what is missing", () => {
    const goals = QUIZ.find((q) => q.id === "goals")!;
    expect(pickProblem(goals, {})).toBe("Pick 2 to continue.");
    expect(pickProblem(goals, { goals: ["career"] })).toBe("Pick 1 more to continue.");
    expect(pickProblem(goals, { goals: ["career", "friends"] })).toBeNull();
  });
});

describe("club facts", () => {
  it("never fills in an unknown", () => {
    expect(hoursText({ hours_min: null, hours_max: null })).toBeNull();
    expect(sizeText({ size_band: null, size_note: null })).toBeNull();
  });
  it("reads naturally", () => {
    expect(hoursText({ hours_min: 4, hours_max: 6 })).toBe("4 to 6 hours a week");
    expect(hoursText({ hours_min: 1, hours_max: 1 })).toBe("1 hour a week");
    expect(hoursText({ hours_min: null, hours_max: 5 })).toBe("Up to 5 hours a week");
  });
});
