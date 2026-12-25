import { z } from "zod";

/** Shared vocabulary. Every other file imports these; do not redefine them. */
export const INTERESTS = ["software", "ai_data", "product", "design", "consulting", "business_finance", "hardware_robotics", "social_impact"] as const;
export const FORMATS = ["client_projects", "build_projects", "competitions", "workshops", "speakers_networking", "community"] as const;
export const GOALS = ["career", "friends", "social", "skills", "challenge", "creative"] as const;
export const SIZE_BANDS = ["small", "medium", "large"] as const; // <30, 30-80, >80 active members
export const GATHERINGS = ["big_events", "small_hangouts", "mostly_work"] as const;
export const ROOMS = ["polished", "scrappy", "scholarly", "family"] as const;
export const ROLES = ["lead", "contribute", "learn"] as const;

export type Interest = (typeof INTERESTS)[number];
export type Format = (typeof FORMATS)[number];
export type Goal = (typeof GOALS)[number];
export type SizeBand = (typeof SIZE_BANDS)[number];
export type Gathering = (typeof GATHERINGS)[number];
export type Room = (typeof ROOMS)[number];
export type Role = (typeof ROLES)[number];

/** 0 = not at all, 3 = defining trait, null = no evidence. */
const score = z.number().int().min(0).max(3).nullable();
const httpUrl = z.url({ protocol: /^https?$/ });

export const clubSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name: z.string().min(2),
  // Our own words, never copied from the source.
  pitch: z.string().min(10).max(160),
  description: z.string().min(40).max(900),
  // Main interest first.
  interests: z.array(z.enum(INTERESTS)).min(1).max(4),
  formats: z.array(z.enum(FORMATS)).min(1).max(4),
  // Editorial scores: a reading of the sources, shown to students as "our read".
  goals: z.object({ career: score, friends: score, social: score, skills: score, challenge: score, creative: score }),
  vibe: z.object({
    gatherings: z.object({ big_events: score, small_hangouts: score, mostly_work: score }),
    rooms: z.object({ polished: score, scrappy: score, scholarly: score, family: score }),
    roles: z.object({ lead: score, contribute: score, learn: score }),
    structure: score, // 0 casual, 3 structured with deadlines
    beginner: score, // 0 expects experience, 3 beginner-friendly
  }),
  // Facts: null unless a listed source states them. Shown as "Not listed".
  size_band: z.enum(SIZE_BANDS).nullable(),
  size_note: z.string().max(120).nullable(),
  hours_min: z.number().min(0).max(40).nullable(),
  hours_max: z.number().min(0).max(40).nullable(),
  requires_application: z.boolean().nullable(),
  deadline: z.string().max(160).nullable(), // free text, only if stated for a current/upcoming cycle
  how_to_join: z.string().max(400).nullable(),
  join_url: httpUrl.nullable(),
  website_url: httpUrl.nullable(),
  sprite_motif: z.string(), // a key in scripts/sprites motifs
  source_urls: z.array(httpUrl),
  verified_at: z.iso.date().nullable(), // date the sources were read
  is_test: z.boolean(),
  review: z.object({
    status: z.enum(["pending", "approved", "rejected"]),
    reviewed_at: z.iso.datetime().nullable(),
    notes: z.string(), // drafter's notes for the owner: gaps, doubts, evidence
  }),
});
export type ClubFile = z.infer<typeof clubSchema>;
/** What the app reads from the database. */
export type Club = Omit<ClubFile, "review"> & { id: string; sprite_path: string; published: boolean };

export const HOURS = ["up_to_3", "up_to_6", "up_to_10", "over_10"] as const;
export const MAJORS = ["eecs_cs", "data_stats", "engineering", "business_econ", "design_arts", "natural_sciences", "social_sciences_humanities", "undeclared"] as const;

export const answersSchema = z.strictObject({
  interests: z.array(z.enum(INTERESTS)).min(1).max(3).refine((a) => new Set(a).size === a.length),
  formats: z.array(z.enum(FORMATS)).min(1).max(2).refine((a) => new Set(a).size === a.length),
  size: z.enum([...SIZE_BANDS, "any"]),
  hours: z.enum(HOURS),
  applications: z.enum(["yes", "some", "open_only"]),
  gathering: z.enum(GATHERINGS),
  room: z.enum(ROOMS),
  structure: z.enum(["structured", "casual", "either"]),
  role: z.enum(ROLES),
  experience: z.enum(["beginner", "experienced", "either"]),
  goals: z.array(z.enum(GOALS)).length(2).refine((a) => new Set(a).size === a.length),
  year: z.enum(["first", "second", "third", "fourth_plus", "transfer", "grad"]),
  major: z.enum(MAJORS),
  wish: z.string().trim().max(500).optional(), // stored, never used for matching
});
export type Answers = z.infer<typeof answersSchema>;
export type QuestionId = keyof Answers;

/** Small public slice sent to the quiz for the "clubs still in play" counter. */
export type ClubFacets = Pick<Club, "slug" | "interests" | "size_band" | "hours_min" | "requires_application">;

export type Match = {
  slug: string;
  rank: number; // 1-3, wild card is 4
  is_wildcard: boolean;
  score: number; // 0-100
  reasons: string[]; // 2-3 sentences built from templates
  notes: string[]; // visible notes for unknown facts, e.g. "Weekly hours aren't listed, so check before you commit."
};
export type Relaxation = { question: "hours" | "applications" | "size"; label: string; gains: number };
export type MatchOutcome = {
  matches: Match[];
  in_play: number; // clubs passing the filters
  total: number;
  short: boolean; // fewer than 4 passed
  relax: Relaxation[]; // best first; empty unless short
};
