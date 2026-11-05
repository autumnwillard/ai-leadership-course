import { readFileSync } from "node:fs";
import { createClient } from "@libsql/client";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { parse } from "yaml";

// Runs after smoke.spec.ts and u1-lessons.spec.ts (files run in name order, one
// worker, shared test DB), so it copes with lesson 1 being complete already, or not.
// The mastery assertions need a known baseline, though: earlier specs answer checks
// on every U1 objective, so this file starts by clearing the answer log. Mastery is
// computed from that log on every request, so nothing else needs resetting.
test.beforeAll(async () => {
  const db = createClient({ url: "file:data/test.db" });
  await db.execute("DELETE FROM attempts");
  db.close();
});

const SHOTS = process.env.SHOT_DIR;
const LESSON = "/m/u1-agent-craft/01-the-agent-loop-felt";

type Options = { id: string; objective: string; options: { text: string; correct?: boolean }[] };
type Q =
  | (Options & { type: "single" })
  | (Options & { type: "multi" })
  | { id: string; objective: string; type: "rank"; items: { text: string }[] };
const quiz = parse(readFileSync("content/modules/u1-agent-craft/quiz.yaml", "utf8")) as { questions: Q[] };

// First compiles under `next dev` can be slow, so page transitions get a longer wait.
const NAV = { timeout: 60_000 };
test.describe.configure({ timeout: 300_000 });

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
  const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.request().headers()["next-action"] !== undefined, NAV);
  await action();
  await saved;
}

async function answer(page: Page, q: Q, correct: boolean) {
  if (q.type === "single") {
    const option = q.options.find((o) => !!o.correct === correct)!;
    await page.getByText(option.text, { exact: true }).click();
  } else if (q.type === "multi") {
    for (const o of q.options.filter((o) => !!o.correct === correct)) {
      await page.getByText(o.text, { exact: true }).click();
    }
  } else {
    const best = q.items[0].text;
    const worst = q.items[q.items.length - 1].text;
    const up = page.getByRole("button", { name: `Move up: ${best}` });
    while (await up.isEnabled()) await up.click();
    // Keyboard focus follows the moved item.
    await expect(page.getByRole("button", { name: `Move down: ${best}` })).toBeFocused();
    const down = page.getByRole("button", { name: `Move down: ${worst}` });
    while (await down.isEnabled()) await down.click();
    if (!correct) await page.getByRole("button", { name: `Move down: ${best}` }).click();
  }
  await page.getByText("Sure", { exact: true }).click();
  await page.getByRole("button", { name: "Check answer" }).click();
}

/** Takes the whole U1 quiz, missing only the first question. */
async function takeQuiz(page: Page, theme: string) {
  await page.goto("/m/u1-agent-craft/quiz");
  await page.getByRole("button", { name: /(Start|Retake) quiz/ }).click(NAV);
  await expect(page.getByRole("heading", { name: "Question 1 of 10" })).toBeFocused();
  await expectNoAxeViolations(page);

  for (const [i, q] of quiz.questions.entries()) {
    await expect(page.getByRole("heading", { name: `Question ${i + 1} of 10` })).toBeVisible();
    const correct = i !== 0;
    await answer(page, q, correct);
    const feedback = page.getByRole("heading", { name: correct ? "Correct." : "Not quite." });
    await expect(feedback).toBeFocused();
    if (i === 0 || q.type === "rank" || q.type === "multi") {
      await expectNoAxeViolations(page);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/quiz-${q.type}-${i + 1}-${theme}.png`, fullPage: true });
    }
    await page.getByRole("button", { name: i === 9 ? "See results" : "Next question" }).click();
  }

  await expect(page.getByRole("heading", { name: "Results" })).toBeFocused();
  await expect(page.getByText("90%")).toBeVisible();
  await expect(page.getByText(/Passed\./)).toBeVisible();
  const loopRow = page.getByRole("row", { name: /u1\.loop/ });
  await expect(loopRow).toContainText("0 / 1");
  await expect(page.getByRole("row", { name: /u1\.brief/ })).toContainText("2 / 2");
  // Mastery comes from the server after the last answer.
  await expect(page.getByRole("row", { name: /u1\.brief/ })).toContainText("Proficient", NAV);
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/quiz-results-${theme}.png`, fullPage: true });
}

test("a check answer is restored after reload, and can be retried", async ({ page }) => {
  await setTheme(page, "dark");
  await page.goto(LESSON);
  const check = page.locator("fieldset", { hasText: "ignores a rule from your first message" });
  const cont = page.getByRole("button", { name: /^Continue/ });
  await expect(page.locator("#main")).toBeVisible(NAV);
  await expect(cont.or(page.getByText("Lesson complete"))).toBeVisible(NAV);
  // Server actions run one at a time, so let each step save land before answering.
  while (!(await check.isVisible())) await saving(page, () => cont.click());

  await check.getByText("The rule is buried under a lot of later context", { exact: false }).click();
  await check.getByText("Unsure", { exact: true }).click();
  await saving(page, () => check.getByRole("button", { name: "Check answer" }).click());
  await expect(check.getByRole("heading", { name: "Correct." })).toBeFocused();

  await page.reload();
  await expect(check.getByRole("heading", { name: "Correct." })).toBeVisible();
  await expect(check.getByText("Saved answer · Unsure")).toBeVisible();
  await expect(check.getByRole("radio", { name: /The rule is buried/ })).toBeChecked();
  await expect(check.getByRole("radio", { name: /The rule is buried/ })).toBeDisabled();
  if (SHOTS) await check.screenshot({ path: `${SHOTS}/check-restored-dark.png` });

  // Try again clears the answer and records a new attempt.
  await check.getByRole("button", { name: "Try again" }).click();
  await expect(check.getByRole("radio").first()).toBeFocused();
  await expect(check.getByRole("button", { name: "Check answer" })).toBeDisabled();
  await check.getByText("The model is being disobedient", { exact: true }).click();
  await check.getByText("Sure", { exact: true }).click();
  await saving(page, () => check.getByRole("button", { name: "Check answer" }).click());
  await expect(check.getByRole("heading", { name: "Not quite." })).toBeFocused();

  await page.reload();
  await expect(check.getByRole("heading", { name: "Not quite." })).toBeVisible();
  await expect(check.getByText("Saved answer · Sure")).toBeVisible();
});

test("the module quiz runs end to end, and mastery shows on the module page and dashboard", async ({ page }) => {
  await setTheme(page, "dark");
  await page.goto("/m/u1-agent-craft");
  await expect(page.getByRole("listitem").filter({ hasText: "u1.brief" })).toContainText("Not started", NAV);
  await page.getByRole("link", { name: /Module quiz/ }).click();
  await expect(page.getByRole("heading", { name: "Before you start" })).toBeVisible(NAV);
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/quiz-intro-dark.png`, fullPage: true });

  await takeQuiz(page, "dark");
  await expect(page.getByRole("row", { name: /u1\.brief/ })).toContainText("Not started → Proficient");

  await page.getByRole("link", { name: "Back to module" }).click();
  await expect(page).toHaveURL(/\/m\/u1-agent-craft$/, NAV);
  await expect(page.getByRole("listitem").filter({ hasText: "u1.brief" })).toContainText("Proficient", NAV);
  await expect(page.getByRole("listitem").filter({ hasText: "u1.plan" })).toContainText("Familiar");
  await expect(page.getByRole("link", { name: /Module quiz/ })).toContainText("Last · 9/10");
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/module-mastery-dark.png`, fullPage: true });

  await page.goto("/");
  await page.getByRole("navigation", { name: "Main menu" }).getByRole("link", { name: /^Progress/ }).focus();
  await expect(page.getByRole("region", { name: "Progress" })).toContainText(/4 of \d+ objectives\s+Proficient\+/, NAV);
  // The deck shows the U1 gauges and links to the quiz.
  const deck = page.getByRole("region", { name: /U1 Agent craft mastery/ });
  await expect(deck.getByRole("link", { name: "U1 quiz" })).toBeVisible();
  await expect(deck.getByRole("listitem").filter({ hasText: "Brief" })).toContainText("Proficient");
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/dashboard-mastery-dark.png`, fullPage: true });
});

test("the quiz, its feedback and results pass axe in light theme", async ({ page }) => {
  await setTheme(page, "light");
  await page.goto("/m/u1-agent-craft/quiz");
  await expect(page.getByText("Last result")).toBeVisible(NAV);
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/quiz-intro-light.png`, fullPage: true });
  await takeQuiz(page, "light");

  await page.goto("/m/u1-agent-craft");
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/module-mastery-light.png`, fullPage: true });
  await page.goto("/");
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/dashboard-mastery-light.png`, fullPage: true });
});
