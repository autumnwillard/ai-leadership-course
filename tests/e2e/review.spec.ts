import { readFileSync } from "node:fs";
import { createClient } from "@libsql/client";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { parse } from "yaml";

// The review queue end to end: complete a lesson, its cards become due, review them with the
// keyboard, then the due count and mastery update.
//
// Specs share one test DB and run in file-name order, and later specs step through U1 lessons
// from scratch. So this file resets the state it touches before and after itself: lesson
// progress, attempts on lesson 6's checks, review attempts, seeded attempts, and card schedules.
// Time control: instead of faking the clock, the test seeds dates in the DB (backdated quiz
// attempts, and a card's `due`), which is what a later day would look like.

const LESSON_SLUG = "06-review-output-fast";
const LESSON = `/m/u1-agent-craft/${LESSON_SLUG}`;
const SHOTS = process.env.SHOT_DIR;
const NAV = { timeout: 60_000 };

type Card = { id: string; lesson: string; objective: string; prompt: string; answer: string };
const cards = (parse(readFileSync("content/modules/u1-agent-craft/cards.yaml", "utf8")) as { cards: Card[] }).cards.filter(
  (c) => c.lesson === LESSON_SLUG,
);
const DAY = 24 * 60 * 60 * 1000;

async function sql(statements: { sql: string; args?: (string | number)[] }[]) {
  const db = createClient({ url: "file:data/test.db" });
  try {
    for (const s of statements) {
      try {
        await db.execute(s);
      } catch (e) {
        // Before the app's first request the tables may not exist yet: nothing to reset.
        if (!String(e).includes("no such table")) throw e;
      }
    }
  } finally {
    db.close();
  }
}

const reset = () =>
  sql([
    { sql: "DELETE FROM lesson_progress" },
    { sql: "DELETE FROM attempts WHERE item_id LIKE 'u1-6.%' OR source = 'review' OR item_id LIKE 'seed.%'" },
    { sql: "DELETE FROM review_log" },
    // Content stays; schedules start over.
    { sql: "DELETE FROM cards" },
  ]);

test.beforeAll(reset);
test.afterAll(reset);
test.describe.configure({ mode: "serial", timeout: 300_000 });

async function setTheme(page: Page, theme: "dark" | "light") {
  await page.addInitScript((t) => {
    localStorage.setItem("theme", t);
    sessionStorage.setItem("sb-boot", "1"); // the home boot sequence has its own spec
  }, theme);
}

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

/** Runs an action and waits for the server action it triggers to finish saving. */
async function saving(page: Page, action: () => Promise<unknown>) {
  const saved = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.request().headers()["next-action"] !== undefined,
    NAV,
  );
  await action();
  await saved;
}

// Home: the Review command in the game menu, its readout, and the top bar's due chip.
const menuReview = (page: Page) => page.getByRole("navigation", { name: "Main menu" }).getByRole("link", { name: /^Review/ });
const reviewReadout = (page: Page) => page.getByRole("region", { name: /^(Reviews due|Review)$/ });
const dueChip = (page: Page) => page.getByRole("banner").getByRole("link", { name: /^Review:/ });

test("completing a lesson unlocks its cards; reviewing them by keyboard updates due count and mastery", async ({ page }) => {
  await setTheme(page, "dark");

  // Nothing unlocked yet.
  await page.goto("/review");
  await expect(page.getByText("Review cards unlock when you complete a lesson")).toBeVisible(NAV);
  await expectNoAxeViolations(page);

  // Seed evidence from three days ago: u1.review was Proficient then, so a correct review today
  // is the spaced check that earns Mastered.
  const threeDaysAgo = Date.now() - 3 * DAY;
  await sql(
    [1, 2, 3, 4].map((i) => ({
      sql: "INSERT INTO attempts (item_id, objective_id, source, correct, confidence, at) VALUES (?, 'u1.review', 'quiz', 1, 'sure', ?)",
      args: [`seed.q${i}`, threeDaysAgo],
    })),
  );

  // Complete lesson 6, missing one check with "Sure" (the confident-wrong path).
  await page.goto(LESSON);
  const cont = page.getByRole("button", { name: /^Continue/ });
  const check = page.locator("fieldset", { hasText: "Which reply gets you evidence fastest?" });
  await expect(cont).toBeVisible(NAV);
  while (!(await check.isVisible())) await saving(page, () => cont.click());
  await check.getByText("Are you sure?", { exact: true }).click();
  await check.getByText("Sure", { exact: true }).click();
  await saving(page, () => check.getByRole("button", { name: "Check answer" }).click());
  await expect(check.getByRole("heading", { name: "Not quite." })).toBeFocused();
  while (await cont.isVisible()) await saving(page, () => cont.click());
  await saving(page, () => page.getByRole("button", { name: "Complete lesson" }).click());
  await expect(page.getByText("Lesson complete")).toBeVisible();

  // The confident miss cost some mastery: not Proficient any more.
  await page.goto("/m/u1-agent-craft");
  await expect(page.getByRole("listitem").filter({ hasText: "u1.review" })).toContainText("Familiar", NAV);

  // The dashboard and the header show the lesson's cards as due.
  await page.goto("/");
  await expect(menuReview(page)).toContainText(`${cards.length} due`, NAV);
  await expect(dueChip(page)).toHaveAccessibleName(`Review: ${cards.length} due`);
  await menuReview(page).focus();
  await expect(reviewReadout(page)).toContainText(`${cards.length} cards`);
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/review-dashboard-dark.png`, fullPage: true });

  // Review every card with the keyboard only.
  await reviewReadout(page).getByRole("link", { name: /Start review/ }).click();
  await expect(page).toHaveURL(/\/review$/, NAV);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(`${cards.length} of ${cards.length} left`, NAV);
  const prompts = new Set(cards.map((c) => c.prompt));
  const grades = ["3", "4", "3"];
  for (let i = 0; i < cards.length; i++) {
    const prompt = page.getByRole("heading", { level: 2 }).first();
    await expect(prompt).toBeFocused();
    const text = (await prompt.textContent()) ?? "";
    expect(prompts.has(text)).toBe(true);
    // The confident miss put every u1.review card first, flagged.
    await expect(page.getByText("Missed with confidence", { exact: true })).toBeVisible();

    await page.keyboard.press("Space");
    const answerHeading = page.getByRole("heading", { name: "Model answer" });
    await expect(answerHeading).toBeFocused();
    const card = cards.find((c) => c.prompt === text)!;
    await expect(page.getByText(card.answer)).toBeVisible();
    await expect(page.getByRole("button", { name: /^Good\s*, next review in/ })).toBeVisible();
    if (i === 0) {
      await expectNoAxeViolations(page);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/review-revealed-dark.png`, fullPage: true });
    }
    await saving(page, () => page.keyboard.press(grades[i % grades.length]));
    await expect(page.getByRole("status")).toContainText(/^(Good|Easy)\. Next review in/);
  }

  await expect(page.getByRole("heading", { name: "Queue clear" })).toBeFocused();
  await expect(page.getByRole("status")).toContainText("Session complete.");
  const end = page.locator("section", { has: page.getByRole("heading", { name: "Queue clear" }) });
  await expect(end).toContainText(`${cards.length} reviewed`);
  await expect(end).toContainText(`${cards.length} Good or Easy`);
  await expect(end).toContainText(/Next card due in \d+ days?/);
  // Mastery comes from the server after the last grade.
  await expect(end.getByRole("listitem").filter({ hasText: "u1.review" })).toContainText("Mastered", NAV);
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/review-end-dark.png`, fullPage: true });

  // Due count is back to zero, and the objective is Mastered on the module page.
  await page.goto("/");
  await expect(menuReview(page)).toContainText("Nothing due", NAV);
  await menuReview(page).focus();
  await expect(reviewReadout(page)).toContainText(/Next card due in \d+ days?/);
  await expect(dueChip(page)).toHaveCount(0);
  await page.goto("/m/u1-agent-craft");
  await expect(page.getByRole("listitem").filter({ hasText: "u1.review" })).toContainText("Mastered", NAV);

  // Every grade went to the review log and the attempt log.
  const db = createClient({ url: "file:data/test.db" });
  const logs = await db.execute("SELECT count(*) AS n FROM review_log");
  const reviews = await db.execute("SELECT count(*) AS n FROM attempts WHERE source = 'review' AND objective_id = 'u1.review'");
  db.close();
  expect(Number(logs.rows[0].n)).toBe(cards.length);
  expect(Number(reviews.rows[0].n)).toBe(cards.length);
});

test("a card that comes due later shows up again; Again repeats it in the session (light theme)", async ({ page }) => {
  await setTheme(page, "light");
  // A few days later: make one reviewed card due by moving its due date into the past.
  await sql([{ sql: "UPDATE cards SET due = ? WHERE id = ?", args: [Date.now() - 60_000, cards[0].id] }]);

  await page.goto("/");
  await expect(menuReview(page)).toContainText("1 due", NAV);
  await expect(dueChip(page)).toHaveAccessibleName("Review: 1 due");
  await expect(page.locator("html")).toHaveClass(/light/);
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/review-dashboard-light.png`, fullPage: true });

  await page.goto("/review");
  const prompt = page.getByRole("heading", { name: cards[0].prompt });
  await expect(prompt).toBeFocused(NAV);
  await expect(page.getByText("Missed with confidence", { exact: true })).toHaveCount(0);
  await expectNoAxeViolations(page);

  // Typing an answer doesn't trigger shortcuts.
  await page.getByLabel(/Your answer/).fill("Ask for the command and output, then read the diff");
  await expect(page.getByRole("heading", { name: "Model answer" })).toHaveCount(0);

  await page.getByRole("button", { name: "Show answer" }).click();
  await expect(page.getByRole("heading", { name: "Model answer" })).toBeFocused();
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/review-revealed-light.png`, fullPage: true });

  await saving(page, () => page.getByRole("button", { name: /^Again/ }).click());
  await expect(page.getByRole("status")).toContainText("comes back at the end of the session");
  await expect(page.getByRole("heading", { name: cards[0].prompt })).toBeFocused();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("1 of 2 left");

  await page.keyboard.press("Space");
  await saving(page, () => page.keyboard.press("3"));
  await expect(page.getByRole("heading", { name: "Queue clear" })).toBeFocused();
  const end = page.locator("section", { has: page.getByRole("heading", { name: "Queue clear" }) });
  await expect(end).toContainText("1 reviewed");
  await expect(end).toContainText("0 Good or Easy");
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/review-end-light.png`, fullPage: true });

  await page.goto("/review");
  await expect(page.getByText(/Nothing is due right now/)).toBeVisible(NAV);
  await expectNoAxeViolations(page);
});
