import { WEIGHTS } from "@/config/weights";
import type { Answers, Club, Format, Goal, Interest, SizeBand } from "@/lib/types";
import { HOUR_CAPS, sharesInterest } from "./filter";
import { hoursFit, isNewcomer, MAJOR_AFFINITY, type Scored } from "./score";

const INTEREST_TEXT: Record<Interest, string> = {
  software: "software",
  ai_data: "AI and data",
  product: "product",
  design: "design",
  consulting: "consulting",
  business_finance: "business and finance",
  hardware_robotics: "hardware and robotics",
  social_impact: "social impact",
};
const FORMAT_TEXT: Record<Format, string> = {
  client_projects: "client projects",
  build_projects: "building things",
  competitions: "competitions",
  workshops: "workshops",
  speakers_networking: "speakers and networking",
  community: "hanging out",
};
const GOAL_TEXT: Record<Goal, string> = {
  career: "career growth",
  friends: "close friends",
  social: "a social scene",
  skills: "new skills",
  challenge: "an academic challenge",
  creative: "creative work",
};
const SIZE_TEXT: Record<SizeBand, string> = {
  small: "under 30 active members",
  medium: "30 to 80 active members",
  large: "more than 80 active members",
};
const SIZE_ASK: Record<SizeBand, string> = {
  small: "You asked for a small group",
  medium: "You asked for a medium-sized club",
  large: "You asked for a big club",
};

/** Filters carry no points, so this places them among the scored traits: below size and format, near room. */
const FILTER_WEIGHT = 5;
const SOFT_FILTER_WEIGHT = 3;

/** An editorial trait is only worth claiming at 2 or 3. For its opposite, only at 0 or 1. */
const strong = (score: number | null): score is number => score !== null && score >= 2;
const weak = (score: number | null): score is number => score !== null && score <= 1;

/** The listed weekly hours in words, to follow a mention of hours. Null when nothing is listed. */
function listedHours({ hours_min: min, hours_max: max }: Club): string | null {
  if (max === null) return min === null ? null : min === 0 ? "no weekly minimum" : `a minimum of ${min}`;
  if (!min) return `up to ${max}`;
  return min === max ? `${max}` : `${min} to ${max}`;
}

type Trait = "interests" | "size" | "format" | "hours" | "applications" | "goals" | "room" | "gathering" | "structure" | "role" | "beginner" | "major";
type Reason = { trait: Trait; weight: number; text: string };

/** How often each trait has explained a match in this result. Repeats count for less, so matches read differently. */
export type UsedTraits = Map<Trait, number>;
const REPEAT_WEIGHT = 0.4;

function interestReason(answers: Answers, club: Club, weight: number): Reason {
  const main = INTEREST_TEXT[club.interests[0]];
  const mainPicked = answers.interests.includes(club.interests[0]);
  const shared = club.interests.filter((interest) => answers.interests.includes(interest)).map((i) => INTEREST_TEXT[i]);
  const tail = mainPicked ? `with ${main} as its main focus` : `alongside its main focus on ${main}`;

  if (shared.length >= 3) return { trait: "interests", weight, text: `This club covers all three interests you picked, ${tail}.` };
  if (shared.length === 2) return { trait: "interests", weight, text: `This club covers two of your picks, ${shared.join(" plus ")}, ${tail}.` };
  if (mainPicked) return { trait: "interests", weight, text: `You picked ${main}, and that's this club's main focus.` };
  return { trait: "interests", weight, text: `You picked ${shared[0]}, which this club works on ${tail}.` };
}

/** Reasons the club fits, in a fixed order that settles ties. Each trait has its own wording, so no two can match. */
function fittingReasons(answers: Answers, { club, points }: Scored): Reason[] {
  const { vibe } = club;
  const reasons: Reason[] = [];
  const add = (trait: Trait, weight: number, text: string) => reasons.push({ trait, weight, text });

  if (sharesInterest(answers, club)) reasons.push(interestReason(answers, club, points.interests));

  // Listed facts.
  if (club.size_band !== null && club.size_band === answers.size) {
    add("size", points.size, `${SIZE_ASK[club.size_band]}, and this one lists ${SIZE_TEXT[club.size_band]}.`);
  }
  const formats = answers.formats.filter((format) => club.formats.includes(format)).map((format) => FORMAT_TEXT[format]);
  if (formats.length > 0) {
    const ending = formats.length === 2 ? "this club does both" : "that's part of what this club does";
    add("format", points.format, `You want a normal week to include ${formats.join(" plus ")}, and ${ending}.`);
  }
  const cap = HOUR_CAPS[answers.hours];
  const hours = listedHours(club);
  if (cap !== Infinity && hours !== null && hoursFit(answers, club) === 1) {
    add("hours", FILTER_WEIGHT, `You can give up to ${cap} hours a week, and this one lists ${hours}.`);
  }
  if (club.requires_application === false && answers.applications !== "yes") {
    if (answers.applications === "open_only") add("applications", FILTER_WEIGHT, "You want open clubs only, and this one doesn't ask for an application.");
    else add("applications", SOFT_FILTER_WEIGHT, "You'd rather be choosy about applications, and this one doesn't ask for one.");
  }

  // Our read of the sources. Every line says so in its own way.
  const goals = answers.goals.filter((goal) => strong(club.goals[goal]));
  if (goals.length > 0) {
    const scores = goals.map((goal) => club.goals[goal] ?? 0);
    const degree = Math.min(...scores) === 3 ? "especially good" : "good";
    add(
      "goals",
      // Weighed by the better goal alone, so goals don't crowd size and vibe out of every explanation.
      ((WEIGHTS.goals / answers.goals.length) * Math.max(...scores)) / 3,
      `You want to leave with ${goals.map((goal) => GOAL_TEXT[goal]).join(" and ")}. Our read is that this club is ${degree} for ${goals.length === 2 ? "both" : "that"}.`,
    );
  }
  const room = vibe.rooms[answers.room];
  if (strong(room)) {
    add("room", points.room, `You'd walk into the ${answers.room} room, and ${room === 3 ? "that's where we'd put this club too" : "we'd say this club leans that way"}.`);
  }
  if (strong(vibe.gatherings[answers.gathering])) {
    const text: Record<Answers["gathering"], string> = {
      big_events: "You like big events, and it looks to us like this club does too.",
      small_hangouts: "You like small hangouts, and it looks to us like they're a big part of this club.",
      mostly_work: "You'd rather focus on the work, and it looks to us like this club would too.",
    };
    add("gathering", points.gathering, text[answers.gathering]);
  }
  if (answers.structure === "structured" && strong(vibe.structure)) {
    add("structure", points.structure, "You want structure. From what we can tell, this club runs on set plans and deadlines.");
  }
  if (answers.structure === "casual" && weak(vibe.structure)) {
    add("structure", points.structure, "You want something casual. From what we can tell, this club keeps things loose.");
  }
  if (strong(vibe.roles[answers.role])) {
    const text: Record<Answers["role"], string> = {
      lead: "You want to lead, and we think there's room to do that here.",
      contribute: "You want to contribute first, and we think there's room to do that here.",
      learn: "You want to learn first, and we think this is a good place to do it.",
    };
    add("role", points.role, text[answers.role]);
  }

  // Beginner-friendliness feeds two traits, so it only gets one line.
  if (strong(vibe.beginner) && answers.experience === "beginner") {
    add("beginner", points.experience, "You want to be around people starting out, and this club seems friendly to beginners.");
  } else if (strong(vibe.beginner) && answers.experience === "either" && isNewcomer(answers)) {
    add("beginner", points.year, `You're ${answers.year === "first" ? "in your first year" : "a new transfer"}, and this club seems friendly to beginners.`);
  }
  if (weak(vibe.beginner) && answers.experience === "experienced") {
    add("beginner", points.experience, "You want people ahead of you, and this club seems to expect some experience.");
  }

  if (MAJOR_AFFINITY[answers.major].includes(club.interests[0])) {
    add("major", points.major, `What you're studying lines up with this club's work on ${INTEREST_TEXT[club.interests[0]]}.`);
  }
  return reasons;
}

/** Plain facts for clubs with too little that fits. The last one always applies when no format matched. */
function fallbackReasons(answers: Answers, club: Club): string[] {
  const texts: string[] = [];
  const hours = listedHours(club);
  if (answers.size === "any" && club.size_band !== null) texts.push(`You're open to any size, and this one lists ${SIZE_TEXT[club.size_band]}.`);
  if (answers.hours === "over_10" && hours !== null) texts.push(`You've got more than 10 hours a week to give, and this one lists ${hours}.`);
  if (!answers.formats.some((format) => club.formats.includes(format))) {
    texts.push(`A normal week here includes ${FORMAT_TEXT[club.formats[0]]}, which isn't what you picked but may be worth a look.`);
  }
  return texts;
}

/** Call once per match, in rank order, sharing one `used` map across the result. */
export function explainReasons(answers: Answers, scored: Scored, isWildcard: boolean, used: UsedTraits): string[] {
  const { club } = scored;
  const main = INTEREST_TEXT[club.interests[0]];
  const reasons: string[] = [];
  if (!sharesInterest(answers, club)) {
    reasons.push(
      isWildcard
        ? `This wild card is outside the interests you picked. Its main focus is ${main}.`
        : `We ran out of clubs in the interests you picked, so this one comes from outside them. Its main focus is ${main}.`,
    );
  }
  const worth = (reason: Reason) => reason.weight * REPEAT_WEIGHT ** (used.get(reason.trait) ?? 0);
  const best = fittingReasons(answers, scored).sort((a, b) => worth(b) - worth(a)).slice(0, 3 - reasons.length);
  for (const { trait } of best) used.set(trait, (used.get(trait) ?? 0) + 1);
  reasons.push(...best.map((reason) => reason.text));
  if (reasons.length < 2) reasons.push(...fallbackReasons(answers, club).slice(0, 2 - reasons.length));
  return reasons.slice(0, 3);
}

/** Notes for unlisted facts, and for hours that can pass the student's limit, only where their answer made the fact matter. */
export function explainNotes(answers: Answers, club: Club): string[] {
  const notes: string[] = [];
  if (answers.hours !== "over_10" && club.hours_min === null) {
    notes.push(
      club.hours_max === null
        ? "Weekly hours aren't listed, so ask before you commit."
        : `Only a weekly maximum is listed (${club.hours_max} ${club.hours_max === 1 ? "hour" : "hours"}), so ask what a normal week takes.`,
    );
  }
  const cap = HOUR_CAPS[answers.hours];
  if (club.hours_min !== null && club.hours_max !== null && club.hours_max > cap) {
    notes.push(`This club lists ${listedHours(club)} hours a week, so a busy week could go past the ${cap} you can give.`);
  }
  if (answers.applications !== "yes" && club.requires_application === null) {
    notes.push("It isn't listed whether you need to apply, so check before you count on it.");
  }
  if (answers.size !== "any" && club.size_band === null) {
    notes.push("The number of active members isn't listed, so ask how many people usually show up.");
  }
  return notes;
}
