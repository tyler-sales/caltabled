import type { Answers, Club, ClubFacets, Relaxation } from "@/lib/types";

// This file also runs in the browser (the live counter), so it only imports types.

/** Most weekly hours each answer allows. */
export const HOUR_CAPS: Record<Answers["hours"], number> = { up_to_3: 3, up_to_6: 6, up_to_10: 10, over_10: Infinity };

export type FilterFacts = Pick<ClubFacets, "size_band" | "hours_min" | "requires_application">;

/** The hard filters. Unanswered questions and unlisted facts never remove a club. */
export function passesFilters(partial: Partial<Answers>, club: FilterFacts): boolean {
  if (partial.hours && club.hours_min !== null && club.hours_min > HOUR_CAPS[partial.hours]) return false;
  if (partial.applications === "open_only" && club.requires_application === true) return false;
  if (partial.size === "small" && club.size_band === "large") return false;
  if (partial.size === "large" && club.size_band === "small") return false;
  return true;
}

export function sharesInterest(partial: Partial<Answers>, club: Pick<ClubFacets, "interests">): boolean {
  return club.interests.some((interest) => partial.interests?.includes(interest));
}

/** Clubs still in play mid-quiz: the hard filters, plus one shared interest once interests are picked. */
export function countInPlay(partial: Partial<Answers>, facets: ClubFacets[]): number {
  const picked = (partial.interests?.length ?? 0) > 0;
  return facets.filter((club) => passesFilters(partial, club) && (!picked || sharesInterest(partial, club))).length;
}

const HOUR_STEPS: { value: Answers["hours"]; label: string }[] = [
  { value: "up_to_6", label: "Allow up to 6 hours a week" },
  { value: "up_to_10", label: "Allow up to 10 hours a week" },
  { value: "over_10", label: "Allow more than 10 hours a week" },
];

/** Every single-filter change that would let more clubs through, biggest gain first. */
export function findRelaxations(answers: Answers, clubs: Club[]): Relaxation[] {
  const count = (a: Answers) => clubs.filter((club) => passesFilters(a, club)).length;
  const current = count(answers);
  const options: Relaxation[] = [];

  for (const { value, label } of HOUR_STEPS) {
    if (HOUR_CAPS[value] <= HOUR_CAPS[answers.hours]) continue;
    const gains = count({ ...answers, hours: value }) - current;
    if (gains > 0) {
      options.push({ question: "hours", label, gains });
      break; // the smallest step that helps
    }
  }
  options.push(
    { question: "applications", label: "Include clubs with applications", gains: count({ ...answers, applications: "some" }) - current },
    { question: "size", label: "Include clubs of any size", gains: count({ ...answers, size: "any" }) - current },
  );
  // Array sort is stable, so equal gains keep the order above.
  return options.filter((option) => option.gains > 0).sort((a, b) => b.gains - a.gains);
}
