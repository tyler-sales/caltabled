import { VIBE_SPLIT, WEIGHTS } from "@/config/weights";
import type { Answers, Club, Interest } from "@/lib/types";
import { HOUR_CAPS } from "./filter";

/** Editorial scores run 0-3. No evidence sits in the middle: better than a 0 or 1, worse than a 2 or 3. */
const UNKNOWN = 0.5;
const fit = (score: number | null) => (score === null ? UNKNOWN : score / 3);
const inverseFit = (score: number | null) => 1 - fit(score);
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** Share of the interest points earned by the club's main interest being one of the student's picks. */
const MAIN_INTEREST_SHARE = 0.55;
/** For students who want to learn first, how much a beginner-friendly club counts next to its teaching. */
const LEARN_BEGINNER_SHARE = 0.4;
/** Points taken off, so totals can't pass 100. Unlisted facts lose half. */
const HOURS_CEILING_PENALTY = 2;
const APPLICATION_PENALTY = 4;

export const MAJOR_AFFINITY: Record<Answers["major"], readonly Interest[]> = {
  eecs_cs: ["software", "ai_data", "hardware_robotics"],
  data_stats: ["ai_data", "software", "business_finance"],
  engineering: ["hardware_robotics", "software", "product"],
  business_econ: ["business_finance", "consulting", "product"],
  design_arts: ["design", "product"],
  natural_sciences: ["ai_data", "hardware_robotics", "social_impact"],
  social_sciences_humanities: ["social_impact", "consulting", "design"],
  undeclared: [],
};

export const isNewcomer = (answers: Answers) => answers.year === "first" || answers.year === "transfer";

/** 1 = fits with room to spare, 0 = at or possibly over the student's limit, 0.5 = not listed. */
export function hoursFit(answers: Answers, club: Pick<Club, "hours_min" | "hours_max">): number {
  const cap = HOUR_CAPS[answers.hours];
  if (cap === Infinity) return 1;
  if (club.hours_min === null && club.hours_max === null) return UNKNOWN;
  return (club.hours_min ?? 0) >= cap || (club.hours_max ?? 0) > cap ? 0 : 1;
}

function sizeFit(answers: Answers, club: Club): number {
  if (answers.size === "any") return 1;
  if (club.size_band === null) return UNKNOWN;
  if (club.size_band === answers.size) return 1;
  return club.size_band === "medium" || answers.size === "medium" ? 0.5 : 0;
}

function interestFit(answers: Answers, club: Club): number {
  const shared = answers.interests.filter((interest) => club.interests.includes(interest)).length;
  const main = answers.interests.includes(club.interests[0]) ? 1 : 0;
  return MAIN_INTEREST_SHARE * main + (1 - MAIN_INTEREST_SHARE) * (shared / answers.interests.length);
}

function structureFit(answers: Answers, club: Club): number {
  if (answers.structure === "either") return 1;
  return answers.structure === "structured" ? fit(club.vibe.structure) : inverseFit(club.vibe.structure);
}

function roleFit(answers: Answers, club: Club): number {
  const role = fit(club.vibe.roles[answers.role]);
  if (answers.role !== "learn") return role;
  return (1 - LEARN_BEGINNER_SHARE) * role + LEARN_BEGINNER_SHARE * fit(club.vibe.beginner);
}

function experienceFit(answers: Answers, club: Club): number {
  if (answers.experience === "either") return 1;
  return answers.experience === "beginner" ? fit(club.vibe.beginner) : inverseFit(club.vibe.beginner);
}

function majorFit(answers: Answers, club: Club): number {
  if (answers.major === "undeclared") return 1;
  const affinity = MAJOR_AFFINITY[answers.major];
  if (affinity.includes(club.interests[0])) return 1;
  return club.interests.some((interest) => affinity.includes(interest)) ? 0.5 : 0;
}

/** Points each trait earned. */
export type Points = {
  interests: number;
  goals: number;
  major: number;
  year: number;
} & Record<keyof typeof VIBE_SPLIT, number>;

export type Scored = {
  club: Club;
  points: Points;
  total: number; // 0-100, unrounded
  wildFit: number; // goals, vibe and hours only
};

/** Drops floating point dust so real ties are ties. */
const tidy = (value: number) => Math.round(value * 1e6) / 1e6;

export function scoreClub(answers: Answers, club: Club): Scored {
  const points: Points = {
    size: VIBE_SPLIT.size * sizeFit(answers, club),
    format: VIBE_SPLIT.format * mean(answers.formats.map((format) => (club.formats.includes(format) ? 1 : 0))),
    gathering: VIBE_SPLIT.gathering * fit(club.vibe.gatherings[answers.gathering]),
    room: VIBE_SPLIT.room * fit(club.vibe.rooms[answers.room]),
    structure: VIBE_SPLIT.structure * structureFit(answers, club),
    role: VIBE_SPLIT.role * roleFit(answers, club),
    experience: VIBE_SPLIT.experience * experienceFit(answers, club),
    interests: WEIGHTS.interests * interestFit(answers, club),
    goals: WEIGHTS.goals * mean(answers.goals.map((goal) => fit(club.goals[goal]))),
    major: (WEIGHTS.background / 2) * majorFit(answers, club),
    year: (WEIGHTS.background / 2) * (isNewcomer(answers) ? fit(club.vibe.beginner) : 1),
  };

  const vibe = points.size + points.format + points.gathering + points.room + points.structure + points.role + points.experience;
  let penalty = HOURS_CEILING_PENALTY * (1 - hoursFit(answers, club));
  if (answers.applications === "some" && club.requires_application !== false) {
    penalty += APPLICATION_PENALTY * (club.requires_application === null ? UNKNOWN : 1);
  }

  const wildFit = vibe + points.goals - penalty;
  const total = wildFit + points.interests + points.major + points.year;
  return { club, points, total: tidy(Math.min(100, Math.max(0, total))), wildFit: tidy(wildFit) };
}

const bySlug = (a: Scored, b: Scored) => (a.club.slug < b.club.slug ? -1 : a.club.slug > b.club.slug ? 1 : 0);
export const byTotal = (a: Scored, b: Scored) => b.total - a.total || bySlug(a, b);
export const byWildFit = (a: Scored, b: Scored) => b.wildFit - a.wildFit || bySlug(a, b);
