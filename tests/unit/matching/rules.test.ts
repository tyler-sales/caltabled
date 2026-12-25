import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DIVERSITY_MARGIN, VIBE_SPLIT, WEIGHTS } from "@/config/weights";
import { countInPlay, matchClubs, passesFilters } from "@/lib/matching";
import { scoreClub } from "@/lib/matching/score";
import type { Answers, Club } from "@/lib/types";
import { BASE, CLUBS, makeClub, student } from "./fixtures";

const sum = (values: Record<string, number>) => Object.values(values).reduce((a, b) => a + b, 0);
const slugs = (answers: Answers, clubs: Club[]) => matchClubs(answers, clubs).matches.map((m) => m.slug);

describe("config", () => {
  it("weights total 100 and the vibe split totals the vibe weight", () => {
    expect(sum(WEIGHTS)).toBe(100);
    expect(sum(VIBE_SPLIT)).toBe(WEIGHTS.vibe);
  });
});

describe("filters", () => {
  const facts = { size_band: null, hours_min: null, requires_application: null };

  it("drops only opposite sizes", () => {
    const passes = (size: Answers["size"], size_band: Club["size_band"]) => passesFilters({ size }, { ...facts, size_band });
    expect([passes("small", "large"), passes("large", "small")]).toEqual([false, false]);
    expect([passes("small", "medium"), passes("large", "medium"), passes("medium", "small"), passes("medium", "large"), passes("any", "large")]).not.toContain(false);
  });

  it("drops clubs that need more hours than the cap, not ones that sit on it", () => {
    expect(passesFilters({ hours: "up_to_3" }, { ...facts, hours_min: 3 })).toBe(true);
    expect(passesFilters({ hours: "up_to_3" }, { ...facts, hours_min: 4 })).toBe(false);
    expect(passesFilters({ hours: "over_10" }, { ...facts, hours_min: 40 })).toBe(true);
  });

  it("drops application clubs only for open_only, and unlisted facts always pass", () => {
    expect(passesFilters({ applications: "open_only" }, { ...facts, requires_application: true })).toBe(false);
    expect(passesFilters({ applications: "some" }, { ...facts, requires_application: true })).toBe(true);
    expect(passesFilters({ applications: "open_only", hours: "up_to_3", size: "small" }, facts)).toBe(true);
  });

  it("counts live as answers come in", () => {
    expect(countInPlay({}, CLUBS)).toBe(CLUBS.length);
    expect(countInPlay({ interests: [] }, CLUBS)).toBe(CLUBS.length);
    expect(countInPlay({ interests: ["hardware_robotics"] }, CLUBS)).toBe(2);
    expect(countInPlay({ interests: ["hardware_robotics"], applications: "open_only" }, CLUBS)).toBe(1);
  });

  it("stays free of zod, since the counter runs in the browser", () => {
    const dir = new URL("../../../src/lib/matching/", import.meta.url);
    for (const file of readdirSync(dir)) {
      const source = readFileSync(new URL(file, dir), "utf8");
      expect(source, file).not.toMatch(/import (?!type)[^;]*from "(@\/lib\/types|zod)"/);
    }
  });
});

describe("scoring", () => {
  const total = (answers: Partial<Answers>, club: Club) => scoreClub(student(answers), club).total;

  it("ranks exact size over adjacent, and lets any size count in full", () => {
    const small = makeClub("a", { size_band: "small" });
    const medium = makeClub("a", { size_band: "medium" });
    expect(total({ size: "small" }, small) - total({ size: "small" }, medium)).toBeCloseTo(VIBE_SPLIT.size / 2);
    expect(total({ size: "any" }, medium)).toBe(total({ size: "medium" }, medium));
  });

  it("treats no evidence as neutral: above a 1, below a 3", () => {
    const withRoom = (scrappy: 1 | 3 | null) => total({ room: "scrappy" }, makeClub("a", { rooms: { scrappy } }));
    expect(withRoom(3)).toBeGreaterThan(withRoom(null));
    expect(withRoom(null)).toBeGreaterThan(withRoom(1));
  });

  it("rewards a matching main interest over a side interest", () => {
    const answers = { interests: ["design"] } satisfies Partial<Answers>;
    expect(total(answers, makeClub("a", { interests: ["design", "software"] }))).toBeGreaterThan(total(answers, makeClub("a", { interests: ["software", "design"] })));
  });

  it("uses beginner-friendliness for students who want to learn", () => {
    const gap = (role: Answers["role"]) => total({ role }, makeClub("a", { beginner: 3 })) - total({ role }, makeClub("a", { beginner: 0 }));
    expect(gap("learn")).toBeGreaterThan(gap("contribute"));
  });

  it("softly penalizes applications for 'some' and clubs at the hours ceiling", () => {
    const applying = makeClub("a", { requires_application: true });
    expect(total({ applications: "some" }, applying)).toBeLessThan(total({ applications: "yes" }, applying));
    const roomy = makeClub("a", { hours_min: 2, hours_max: 4 });
    const tight = makeClub("a", { hours_min: 6, hours_max: 6 });
    expect(total({ hours: "up_to_6" }, tight)).toBeLessThan(total({ hours: "up_to_6" }, roomy));
  });

  it("reaches 100 for a perfect club", () => {
    const perfect = makeClub("a", {
      formats: ["build_projects"], goals: { skills: 3, career: 3 }, gatherings: { mostly_work: 3 }, rooms: { scrappy: 3 }, roles: { contribute: 3 },
    });
    expect(total({}, perfect)).toBe(100);
  });
});

describe("picking", () => {
  const good = { goals: { skills: 3, career: 3 } } as const;

  it("swaps the third club for a close one with another main interest", () => {
    const same = ["a", "b", "c"].map((slug) => makeClub(slug, { ...good, interests: ["software"] }));
    const close = makeClub("d", { ...good, goals: { skills: 3, career: 2 }, interests: ["design"] });
    const far = makeClub("d", { interests: ["design"], goals: { skills: 0, career: 0 } });
    const answers = student({ interests: ["software", "design"] });
    const third = scoreClub(answers, same[2]).total;
    expect(third - scoreClub(answers, close).total).toBeLessThanOrEqual(DIVERSITY_MARGIN);
    expect(third - scoreClub(answers, far).total).toBeGreaterThan(DIVERSITY_MARGIN);
    expect(slugs(answers, [...same, close])).toEqual(["a", "b", "d"]);
    expect(slugs(answers, [...same, far])).toEqual(["a", "b", "c"]);
  });

  it("breaks ties by slug and never fakes a wild card", () => {
    const outcome = matchClubs(BASE, ["d", "b", "c", "a"].map((slug) => makeClub(slug)));
    expect(outcome.matches.map((m) => m.slug)).toEqual(["a", "b", "c"]);
    expect(outcome.matches.some((m) => m.is_wildcard)).toBe(false);
  });

  it("picks the wild card on goals, vibe and hours", () => {
    const inside = ["a", "b", "c"].map((slug) => makeClub(slug));
    const dull = makeClub("m", { interests: ["design"], goals: { skills: 0, career: 0 } });
    const great = makeClub("z", { ...good, interests: ["consulting"] });
    const wild = matchClubs(BASE, [dull, great, ...inside]).matches[3];
    expect(wild).toMatchObject({ slug: "z", rank: 4, is_wildcard: true });
    expect(wild.reasons[0]).toContain("outside the interests you picked");
  });

  it.each([0, 1, 2, 3])("handles %i clubs", (count) => {
    const clubs = CLUBS.slice(0, count);
    const outcome = matchClubs(BASE, clubs);
    expect(outcome).toMatchObject({ in_play: count, total: count, short: true, relax: [] });
    expect(outcome.matches).toHaveLength(count);
  });
});

describe("relaxing", () => {
  it("lists single changes that gain clubs, best first", () => {
    const clubs = [
      makeClub("fits"),
      makeClub("ten-1", { hours_min: 8 }), makeClub("ten-2", { hours_min: 9 }), makeClub("lots", { hours_min: 20 }),
      makeClub("apply", { requires_application: true }),
      makeClub("both", { requires_application: true, size_band: "large" }),
    ];
    const outcome = matchClubs(student({ hours: "up_to_3", applications: "open_only", size: "small" }), clubs);
    expect(outcome.in_play).toBe(1);
    // Six hours gains nothing, so the next useful step is offered. Size alone gains nothing either.
    expect(outcome.relax).toEqual([
      { question: "hours", label: "Allow up to 10 hours a week", gains: 2 },
      { question: "applications", label: "Include clubs with applications", gains: 1 },
    ]);
  });

  it("stays quiet when enough clubs passed", () => {
    expect(matchClubs(BASE, CLUBS)).toMatchObject({ short: false, relax: [] });
  });
});

describe("explaining", () => {
  const text = (answers: Partial<Answers>, club: Club) => matchClubs(student(answers), [club]).matches[0];

  it("notes unlisted facts only when the student's answer needed them", () => {
    const unknown = makeClub("a");
    expect(text({ size: "small", hours: "up_to_3", applications: "open_only" }, unknown).notes).toHaveLength(3);
    expect(text({ size: "any", hours: "over_10", applications: "yes" }, unknown).notes).toEqual([]);
    expect(text({ hours: "up_to_3" }, makeClub("a", { hours_max: 5 })).notes[0]).toContain("5 hours");
  });

  it("never claims weak or unknown traits", () => {
    const answers: Partial<Answers> = { size: "small", hours: "up_to_3", applications: "open_only", structure: "structured", role: "lead", experience: "beginner" };
    const weak = makeClub("a", { goals: { skills: 1, career: 1 }, gatherings: { mostly_work: 1 }, rooms: { scrappy: 1 }, roles: { lead: 1 }, structure: 1, beginner: 1 });
    for (const club of [weak, makeClub("a")]) {
      const reasons = text(answers, club).reasons;
      expect(reasons).toHaveLength(2);
      expect(reasons.join(" ")).not.toMatch(/our read|we'd|we think|looks to us|what we can tell|seems|active members|hours a week|doesn't ask/i);
    }
  });

  it("states facts as listed and opinions as our read", () => {
    const [size, goals] = text(
      { size: "small", interests: ["design"], formats: ["competitions"] },
      makeClub("a", { size_band: "small", goals: { skills: 3, career: 2 } }),
    ).reasons.slice(1);
    expect(size).toBe("You asked for a small group, and this one lists under 30 active members.");
    expect(goals).toBe("You want to leave with new skills and career growth. Our read is that this club is good for both.");
  });
});

describe("reasons across a result", () => {
  it("don't repeat word for word when lookalike clubs have other strengths to mention", () => {
    const [club] = CLUBS;
    const twins = ["a", "b", "c", "d"].map((slug) => ({ ...club, slug, id: slug, name: slug }));
    const answers = student({
      interests: [club.interests[0]], formats: [club.formats[0]], size: club.size_band ?? "any", hours: "over_10", applications: "yes",
    });
    const [first, second] = matchClubs(answers, twins).matches;
    expect(second.reasons).not.toEqual(first.reasons);
  });
});

describe("hours that can pass the limit", () => {
  const notesFor = (hours: Answers["hours"], hours_max: number) => matchClubs(student({ hours }), [makeClub("x", { hours_min: 6, hours_max })]).matches[0].notes.join(" ");
  it("warns when a club's top end is above what the student can give", () => {
    expect(notesFor("up_to_6", 12)).toContain("6 to 12 hours a week");
    expect(notesFor("up_to_6", 6)).not.toContain("could go past");
    expect(notesFor("over_10", 12)).not.toContain("could go past");
  });
});
