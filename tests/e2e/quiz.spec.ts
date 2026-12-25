import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { answer, heading, OPEN_STUDENT, STRICT_STUDENT, takeQuiz } from "./helpers";

test("a student goes from the start page to a club", async ({ page, context }) => {
  // Test clubs link to example addresses. Answer for them, so the test never leaves this computer.
  await context.route((url) => url.hostname !== "127.0.0.1", (route) => route.fulfill({ body: "outside page", contentType: "text/html" }));
  await page.goto("/");
  await page.getByRole("link", { name: "Start the quiz" }).click();
  await takeQuiz(page, OPEN_STUDENT);

  await expect(page.getByText("Best match")).toBeVisible();
  await expect(page.getByText("Test data").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Why it fits" }).first()).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/undefined|\bnull\b|NaN/);

  const click = page.waitForRequest((r) => r.url().endsWith("/api/events") && (r.postData() ?? "").includes("club_click"));
  await page.getByRole("link", { name: "All details and sources" }).first().click();
  await click;
  await expect(page).toHaveURL(/\/clubs\//);
  await expect(heading(page)).toContainText("Test Club");
});

test("outside links open in a new tab and count as a click", async ({ page, context }) => {
  await context.route((url) => url.hostname !== "127.0.0.1", (route) => route.fulfill({ body: "outside page", contentType: "text/html" }));
  await takeQuiz(page, OPEN_STUDENT);
  const link = page.getByRole("link", { name: /opens in a new tab/ }).first();
  const click = page.waitForRequest((r) => r.url().endsWith("/api/events") && (r.postData() ?? "").includes("club_click"));
  const popup = context.waitForEvent("page");
  await link.click();
  await Promise.all([click, popup]);
});

test("answers survive a refresh, and back shows the last pick", async ({ page }) => {
  await page.goto("/quiz");
  await answer(page, "interests", OPEN_STUDENT);
  await answer(page, "size", OPEN_STUDENT);
  await page.reload();
  await expect(heading(page)).toHaveText("How many hours a week can you give?");
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.locator('input[value="any"]')).toBeChecked();
});

test("the counter shrinks as answers narrow the list", async ({ page }) => {
  await page.goto("/quiz");
  const count = async () => Number(await page.locator("strong").first().textContent());
  await expect(page.getByText("clubs still in play").first()).toBeVisible();
  const before = await count();
  for (const id of ["interests", "size", "hours", "applications"]) await answer(page, id, STRICT_STUDENT);
  await expect(heading(page)).toHaveText("What should a normal week look like?");
  expect(await count()).toBeLessThan(before);
});

test("strict limits give an honest short list with a way to loosen them", async ({ page }) => {
  await takeQuiz(page, STRICT_STUDENT);
  await expect(page.getByRole("heading", { name: /your limits/ })).toBeVisible();
  await page.getByRole("link", { name: /^(Allow|Include)/ }).first().click();
  await expect(page).toHaveURL(/\/quiz\?q=/);
  await expect(page.getByRole("button", { name: "Show my matches" })).toBeVisible();
});

test("only the person who took the quiz can delete it", async ({ page, browser }) => {
  await takeQuiz(page, OPEN_STUDENT);
  const url = page.url();
  const friend = await (await browser.newContext()).newPage();
  await friend.goto(url);
  await expect(friend.getByText("Best match")).toBeVisible();
  await expect(friend.getByRole("button", { name: "Delete my answers" })).toHaveCount(0);

  await page.getByRole("button", { name: "Delete my answers" }).click();
  await page.getByRole("button", { name: "Yes, delete them" }).click();
  await page.waitForURL("/");
  expect((await friend.goto(url))!.status()).toBe(404);
});

test("the sign-in link works once, from the local outbox", async ({ page, browser }) => {
  await takeQuiz(page, OPEN_STUDENT);
  await page.getByLabel("Email address").fill("student@example.com");
  await page.getByRole("button", { name: "Save to outbox" }).click();
  await expect(page.getByText("Open the newest file there")).toBeVisible();

  const dir = ".data/e2e/outbox";
  expect(existsSync(dir)).toBe(true);
  const newest = readdirSync(dir).filter((f) => f.endsWith(".txt")).sort((a, b) => statSync(path.join(dir, b)).mtimeMs - statSync(path.join(dir, a)).mtimeMs)[0];
  const link = readFileSync(path.join(dir, newest), "utf8").match(/http:\/\/\S+/)![0];

  await page.goto(link);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("/saved");
  await expect(page.getByText("student@example.com")).toBeVisible();

  const other = await (await browser.newContext()).newPage();
  await other.goto(link);
  await other.getByRole("button", { name: "Sign in" }).click();
  await expect(other.getByRole("heading", { name: "This link doesn't work" })).toBeVisible();
});

test("owner pages and unknown addresses are not found", async ({ page }) => {
  for (const url of ["/review", "/stats", "/clubs/not-a-club", "/results/not-a-result", "/nope"]) {
    expect((await page.goto(url))!.status(), url).toBe(404);
  }
  expect((await page.request.post("/api/admin/clubs/blueprint", { data: { status: "approved" } })).status()).toBe(404);
});
