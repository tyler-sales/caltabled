import { expect, type Page } from "@playwright/test";
import { QUIZ } from "../../src/config/quiz";

type Picks = Record<string, string | string[]>;

/** A student whose answers leave most clubs in play. */
export const OPEN_STUDENT: Picks = {
  interests: ["software", "ai_data"], size: "any", hours: "over_10", applications: "yes", formats: ["build_projects"], room: "scrappy", gathering: "small_hangouts",
  structure: "either", role: "contribute", experience: "either", goals: ["skills", "friends"], year: "second", major: "eecs_cs", wish: "Build a tiny robot",
};
/** A student whose limits rule most clubs out. */
export const STRICT_STUDENT: Picks = { ...OPEN_STUDENT, size: "small", hours: "up_to_3", applications: "open_only" };

export const heading = (page: Page) => page.getByRole("heading", { level: 1 });

export async function answer(page: Page, id: string, picks: Picks) {
  const question = QUIZ.find((q) => q.id === id)!;
  await expect(heading(page)).toHaveText(question.title);
  if (question.kind === "text") return page.getByRole("textbox").fill(String(picks[id]));
  for (const value of [picks[id]].flat()) await page.locator(`input[value="${value}"]`).click();
  if (question.kind === "multi") await page.getByRole("button", { name: "Continue", exact: true }).click();
}

export async function takeQuiz(page: Page, picks: Picks) {
  await page.goto("/quiz");
  for (const { id } of QUIZ) await answer(page, id, picks);
  await page.getByRole("button", { name: "Show my matches" }).click();
  await page.waitForURL(/\/results\/[0-9a-f-]{36}$/);
}
