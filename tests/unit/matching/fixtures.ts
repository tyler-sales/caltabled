import {
  FORMATS, GATHERINGS, GOALS, HOURS, INTERESTS, MAJORS, ROLES, ROOMS, SIZE_BANDS,
  type Answers, type Club,
} from "@/lib/types";

type Vibe = Club["vibe"];
type Overrides = Partial<Omit<Club, "goals" | "vibe">> & {
  goals?: Partial<Club["goals"]>;
  gatherings?: Partial<Vibe["gatherings"]>;
  rooms?: Partial<Vibe["rooms"]>;
  roles?: Partial<Vibe["roles"]>;
  structure?: Vibe["structure"];
  beginner?: Vibe["beginner"];
};

/** A club with nothing known beyond its interests and formats, plus whatever a test sets. */
export function makeClub(slug: string, overrides: Overrides = {}): Club {
  const { goals, gatherings, rooms, roles, structure = null, beginner = null, ...rest } = overrides;
  return {
    id: `id-${slug}`,
    slug,
    name: `Test ${slug}`,
    pitch: "A synthetic club for tests.",
    description: "A synthetic club that only exists in the matching tests, nowhere else.",
    interests: ["software"],
    formats: ["workshops"],
    goals: { career: null, friends: null, social: null, skills: null, challenge: null, creative: null, ...goals },
    vibe: {
      gatherings: { big_events: null, small_hangouts: null, mostly_work: null, ...gatherings },
      rooms: { polished: null, scrappy: null, scholarly: null, family: null, ...rooms },
      roles: { lead: null, contribute: null, learn: null, ...roles },
      structure,
      beginner,
    },
    size_band: null, size_note: null, hours_min: null, hours_max: null, requires_application: null,
    deadline: null, how_to_join: null, join_url: null, website_url: null,
    sprite_motif: "robot", sprite_path: "/x.png", source_urls: [], verified_at: null,
    is_test: true, published: true,
    ...rest,
  };
}

export const CLUBS: Club[] = [
  makeClub("cozy-coders", {
    interests: ["software"], formats: ["workshops", "community"], size_band: "small", hours_min: 1, hours_max: 3, requires_application: false,
    goals: { friends: 3, skills: 2, social: 1, career: 0 }, gatherings: { small_hangouts: 3, big_events: 0 }, rooms: { family: 3, scrappy: 2, polished: 0 },
    roles: { learn: 3, lead: 1 }, structure: 0, beginner: 3,
  }),
  makeClub("ship-crew", {
    interests: ["software", "product"], formats: ["build_projects"], size_band: "medium", hours_min: 5, hours_max: 8, requires_application: true,
    goals: { skills: 3, career: 2, friends: 1 }, gatherings: { mostly_work: 3, small_hangouts: 1 }, rooms: { scrappy: 3, family: 1 },
    roles: { contribute: 3, learn: 1 }, structure: 2, beginner: 1,
  }),
  makeClub("hack-arena", {
    interests: ["software", "hardware_robotics"], formats: ["competitions", "build_projects"], size_band: "medium", hours_min: 8, hours_max: 14, requires_application: true,
    goals: { challenge: 3, skills: 3, friends: 1 }, gatherings: { mostly_work: 3, big_events: 1 }, rooms: { scrappy: 3, scholarly: 1 },
    roles: { contribute: 3, lead: 2, learn: 0 }, structure: 3, beginner: 0,
  }),
  makeClub("code-hall", {
    interests: ["software"], formats: ["speakers_networking", "community"], size_band: "large", hours_min: 0, hours_max: 2, requires_application: false,
    goals: { social: 3, career: 2, friends: 1, challenge: 0 }, gatherings: { big_events: 3, small_hangouts: 0 }, rooms: { polished: 2, scholarly: 0 },
    roles: { learn: 2, lead: 1 }, structure: 1, beginner: 3,
  }),
  makeClub("paper-circle", {
    interests: ["ai_data"], formats: ["workshops"], size_band: "small", hours_min: 2, hours_max: 4, requires_application: false,
    goals: { challenge: 3, skills: 2, social: 0 }, gatherings: { small_hangouts: 3, big_events: 0 }, rooms: { scholarly: 3, polished: 1 },
    roles: { learn: 3, contribute: 1 }, structure: 1, beginner: 2,
  }),
  makeClub("model-lab", {
    interests: ["ai_data", "software"], formats: ["build_projects", "client_projects"], size_band: "medium", hours_min: 6, hours_max: 10, requires_application: true,
    goals: { skills: 3, career: 3, friends: 1 }, gatherings: { mostly_work: 3 }, rooms: { scholarly: 2, scrappy: 2 },
    roles: { contribute: 3 }, structure: 3, beginner: 1,
  }),
  makeClub("data-commons", {
    interests: ["ai_data", "social_impact"], formats: ["workshops", "speakers_networking"], size_band: "large", hours_min: 1, hours_max: 3, requires_application: false,
    goals: { skills: 2, social: 2, career: 2 }, gatherings: { big_events: 3 }, rooms: { scholarly: 2, family: 1 },
    roles: { learn: 3 }, structure: 1, beginner: 3,
  }),
  makeClub("product-table", {
    interests: ["product", "design"], formats: ["build_projects", "workshops"], size_band: "small", hours_min: 4, hours_max: 6, requires_application: true,
    goals: { career: 3, creative: 2, skills: 2 }, gatherings: { mostly_work: 2, small_hangouts: 2 }, rooms: { polished: 2, scrappy: 2 },
    roles: { contribute: 2, lead: 2 }, structure: 2, beginner: 1,
  }),
  makeClub("pixel-parlor", {
    interests: ["design"], formats: ["workshops", "community"], size_band: "small", hours_min: 1, hours_max: 3, requires_application: false,
    goals: { creative: 3, friends: 3, career: 1 }, gatherings: { small_hangouts: 3, mostly_work: 0 }, rooms: { family: 2, scrappy: 2, polished: 0 },
    roles: { learn: 3, contribute: 2 }, structure: 0, beginner: 3,
  }),
  makeClub("design-forum", {
    interests: ["design", "product"], formats: ["speakers_networking", "client_projects"], size_band: "large", hours_min: 2, hours_max: 5, requires_application: false,
    goals: { creative: 2, social: 3, career: 2 }, gatherings: { big_events: 3 }, rooms: { polished: 3 },
    roles: { contribute: 2, lead: 2 }, structure: 2, beginner: 2,
  }),
  makeClub("strategy-house", {
    interests: ["consulting", "business_finance"], formats: ["client_projects", "speakers_networking"], size_band: "medium", hours_min: 10, hours_max: 15, requires_application: true,
    goals: { career: 3, friends: 2, social: 2 }, gatherings: { mostly_work: 2, small_hangouts: 1 }, rooms: { polished: 3, family: 2 },
    roles: { contribute: 3, lead: 2 }, structure: 3, beginner: 1,
  }),
  makeClub("impact-advisors", {
    interests: ["consulting", "social_impact"], formats: ["client_projects"], size_band: "small", hours_min: 5, hours_max: 7, requires_application: true,
    goals: { career: 2, friends: 3, skills: 2 }, gatherings: { small_hangouts: 2, mostly_work: 2 }, rooms: { polished: 2, family: 3 },
    roles: { contribute: 3, learn: 2 }, structure: 2, beginner: 2,
  }),
  makeClub("case-night", {
    interests: ["consulting"], formats: ["competitions", "workshops"], size_band: "large", hours_min: 2, hours_max: 4, requires_application: false,
    goals: { career: 2, challenge: 2, social: 2 }, gatherings: { big_events: 3 }, rooms: { polished: 2 },
    roles: { learn: 3, lead: 1 }, structure: 1, beginner: 3,
  }),
  makeClub("market-society", {
    interests: ["business_finance"], formats: ["speakers_networking"], size_band: "large", hours_min: 1, hours_max: 2, requires_application: false,
    goals: { career: 3, social: 3, creative: 0 }, gatherings: { big_events: 3 }, rooms: { polished: 3, scrappy: 0 },
    roles: { learn: 2 }, structure: 1, beginner: 2,
  }),
  makeClub("robot-garage", {
    interests: ["hardware_robotics"], formats: ["build_projects", "competitions"], size_band: "medium", hours_min: 6, hours_max: 12, requires_application: false,
    goals: { skills: 3, challenge: 3, friends: 2 }, gatherings: { mostly_work: 3, small_hangouts: 1 }, rooms: { scrappy: 3 },
    roles: { contribute: 3, lead: 2, learn: 2 }, structure: 2, beginner: 2,
  }),
  // Nothing listed and nothing scored.
  makeClub("mystery-club", { interests: ["social_impact", "software"], formats: ["community"] }),
];

export const bySlug = (slug: string): Club => {
  const club = CLUBS.find((c) => c.slug === slug);
  if (!club) throw new Error(`No fixture club ${slug}`);
  return club;
};

export const BASE: Answers = {
  interests: ["software"], formats: ["build_projects"], size: "any", hours: "over_10", applications: "yes", gathering: "mostly_work",
  room: "scrappy", structure: "either", role: "contribute", experience: "either", goals: ["skills", "career"], year: "second", major: "undeclared",
};
export const student = (overrides: Partial<Answers>): Answers => ({ ...BASE, ...overrides });

/** Small seeded generator (mulberry32), so samples are the same on every run. */
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function randomAnswers(random: () => number): Answers {
  const one = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
  const some = <T>(items: readonly T[], min: number, max: number): T[] =>
    shuffle(items, random).slice(0, min + Math.floor(random() * (max - min + 1)));
  return {
    interests: some(INTERESTS, 1, 3), formats: some(FORMATS, 1, 2), size: one([...SIZE_BANDS, "any"] as const), hours: one(HOURS),
    applications: one(["yes", "some", "open_only"] as const), gathering: one(GATHERINGS), room: one(ROOMS),
    structure: one(["structured", "casual", "either"] as const), role: one(ROLES), experience: one(["beginner", "experienced", "either"] as const),
    goals: some(GOALS, 2, 2), year: one(["first", "second", "third", "fourth_plus", "transfer", "grad"] as const), major: one(MAJORS),
  };
}
