import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { QUIZ } from "../../src/config/quiz";
import { answer, OPEN_STUDENT } from "./helpers";

async function check(page: Page, where: string) {
  // Let entry animations finish, so colors are measured at full strength.
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${where}: ${v.id} ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sideways, `${where} scrolls sideways`).toBe(0);
}

for (const colorScheme of ["light", "dark"] as const) {
  test(`every screen passes WCAG AA checks in ${colorScheme}`, async ({ browser }) => {
    const page = await (await browser.newContext({ colorScheme, viewport: { width: 375, height: 812 } })).newPage();
    for (const url of ["/", "/about", "/saved", "/auth/verify?token=abcdefghijklmnopqrstuvwxyz", "/nope"]) {
      await page.goto(url);
      await check(page, url);
    }
    await page.goto("/quiz");
    for (const { id } of QUIZ) {
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(QUIZ.find((q) => q.id === id)!.title);
      await check(page, `quiz ${id}`);
      await answer(page, id, OPEN_STUDENT);
    }
    await page.getByRole("button", { name: "Show my matches" }).click();
    await page.waitForURL(/\/results\//);
    await check(page, "results");
    await page.getByRole("link", { name: "All details and sources" }).first().click();
    await page.waitForURL(/\/clubs\//);
    await check(page, "club");
  });
}
