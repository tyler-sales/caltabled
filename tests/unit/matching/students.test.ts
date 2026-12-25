import { describe, expect, it } from "vitest";
import { matchClubs } from "@/lib/matching";
import type { Answers, MatchOutcome } from "@/lib/types";
import { bySlug, CLUBS, student } from "./fixtures";

const run = (answers: Partial<Answers>) => matchClubs(student(answers), CLUBS);
const top = (outcome: MatchOutcome) => outcome.matches.filter((m) => !m.is_wildcard).map((m) => m.slug);
const all = (outcome: MatchOutcome) => outcome.matches.map((m) => m.slug);

describe("sample students", () => {
  it("first-year beginner who wants a small casual group", () => {
    const outcome = run({
      interests: ["software", "design"], formats: ["workshops", "community"], size: "small", hours: "up_to_3", applications: "some", gathering: "small_hangouts",
      room: "family", structure: "casual", role: "learn", experience: "beginner", goals: ["friends", "skills"], year: "first", major: "undeclared",
    });
    expect(top(outcome).slice(0, 2).sort()).toEqual(["cozy-coders", "pixel-parlor"]);
    expect(all(outcome)).not.toContain("hack-arena");
    expect(all(outcome)).not.toContain("code-hall");
    expect(outcome.matches[0].reasons.join(" ")).toContain("under 30 active members");
  });

  it("experienced engineer after competitions", () => {
    const outcome = run({
      interests: ["software", "hardware_robotics"], formats: ["competitions", "build_projects"], size: "medium", structure: "structured",
      experience: "experienced", goals: ["challenge", "skills"], year: "third", major: "eecs_cs",
    });
    expect(top(outcome)[0]).toBe("hack-arena");
    expect(top(outcome)).toContain("robot-garage");
    expect(all(outcome)).not.toContain("cozy-coders");
  });

  it("open clubs only with 3 hours", () => {
    const outcome = run({ interests: ["software", "ai_data"], hours: "up_to_3", applications: "open_only", formats: ["workshops"], role: "learn" });
    for (const slug of all(outcome)) {
      expect(bySlug(slug).requires_application).not.toBe(true);
      expect(bySlug(slug).hours_min ?? 0).toBeLessThanOrEqual(3);
    }
    expect(top(outcome)).toContain("paper-circle");
  });

  it("aspiring consultant who wants a polished, demanding club", () => {
    const outcome = run({
      interests: ["consulting", "business_finance"], formats: ["client_projects"], size: "medium", room: "polished", structure: "structured",
      goals: ["career", "friends"], major: "business_econ",
    });
    expect(top(outcome)[0]).toBe("strategy-house");
    expect(top(outcome)).toContain("impact-advisors");
  });

  it("the same consultant with only 6 hours loses the demanding club", () => {
    const outcome = run({
      interests: ["consulting", "business_finance"], formats: ["client_projects"], size: "medium", hours: "up_to_6", room: "polished",
      structure: "structured", goals: ["career", "friends"], major: "business_econ",
    });
    expect(all(outcome)).not.toContain("strategy-house");
    expect(top(outcome)[0]).toBe("impact-advisors");
  });

  it("social butterfly who wants a big scene", () => {
    const outcome = run({
      interests: ["business_finance", "design"], formats: ["speakers_networking"], size: "large", hours: "up_to_6", gathering: "big_events",
      room: "polished", structure: "either", role: "learn", goals: ["social", "career"],
    });
    expect(top(outcome).slice(0, 2).sort()).toEqual(["design-forum", "market-society"]);
    expect(all(outcome).map((slug) => bySlug(slug).size_band)).not.toContain("small");
  });

  it("researcher who likes papers and small groups", () => {
    const outcome = run({
      interests: ["ai_data"], formats: ["workshops"], size: "small", hours: "up_to_6", gathering: "small_hangouts", room: "scholarly", role: "learn",
      goals: ["challenge", "skills"], major: "natural_sciences",
    });
    expect(top(outcome)[0]).toBe("paper-circle");
    expect(all(outcome)).not.toContain("data-commons");
  });

  it("new transfer leans to beginner-friendly clubs", () => {
    const answers: Partial<Answers> = { interests: ["consulting"], formats: ["workshops"], role: "learn", experience: "beginner", goals: ["career", "social"], year: "transfer" };
    const outcome = run(answers);
    expect(top(outcome)[0]).toBe("case-night");
    const lead = (year: Answers["year"]) => {
      const { matches } = run({ ...answers, year });
      const score = (slug: string) => matches.find((m) => m.slug === slug)?.score ?? 0;
      return score("case-night") - score("strategy-house");
    };
    expect(lead("transfer")).toBeGreaterThan(lead("third"));
  });

  it("designer who wants creative work with friends", () => {
    const outcome = run({
      interests: ["design"], formats: ["workshops"], size: "small", hours: "up_to_6", gathering: "small_hangouts", room: "scrappy", structure: "casual",
      role: "learn", goals: ["creative", "friends"], major: "design_arts",
    });
    expect(top(outcome)[0]).toBe("pixel-parlor");
    expect(all(outcome)).not.toContain("design-forum"); // large
    expect(top(outcome)).toContain("product-table");
  });

  it("roboticist with one niche interest is told when picks come from outside it", () => {
    const outcome = run({ interests: ["hardware_robotics"], formats: ["build_projects"], goals: ["skills", "challenge"], major: "engineering" });
    expect(top(outcome).slice(0, 2).sort()).toEqual(["hack-arena", "robot-garage"]);
    const filler = outcome.matches[2];
    expect(bySlug(filler.slug).interests).not.toContain("hardware_robotics");
    expect(filler.reasons[0]).toContain("outside");
  });
});
