import { readFileSync } from "node:fs";
import { createClient } from "@libsql/client";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { parse } from "yaml";
import { CORE } from "./course";

// Runs after smoke.spec.ts and u1-lessons.spec.ts (files run in name order, one
// worker, shared test DB), so it copes with lesson 1 being complete already, or not.
// The mastery assertions need a known baseline, though: earlier specs answer checks
// on every U1 objective, so this file starts by clearing the answer log. Mastery is
// computed from that log on every request, so nothing else needs resetting.
test.beforeAll(async () => {
  const db = createClient({ url: "file:data/test.db", timeout: 5000 });
  await db.execute("DELETE FROM attempts");
  // With no deeper lesson finished, the quiz asks about the core lessons only.
  await db.execute("DELETE FROM lesson_progress");
  db.close();
});

const SHOTS = process.env.SHOT_DIR;
const LESSON = "/m/u1-agent-craft/01-the-agent-loop-felt";

/** The question to miss, which U1.1 teaches. */
const MISSED = "u1.q.no-read";

type Shared = { id: string; objective: string; scenario: string; prompt: string };
type Options = Shared & { options: { text: string; correct?: boolean; why: string }[] };
type Q =
  | (Options & { type: "single" })
  | (Options & { type: "multi" })
  | (Shared & { type: "rank"; items: { text: string }[] });
const quiz = parse(readFileSync("content/modules/u1-agent-craft/quiz.yaml", "utf8")) as { questions: Q[] };
const inCore = new Set(CORE.flatMap((l) => l.objectives));
const asked = quiz.questions.filter((q) => inCore.has(q.objective));
const N = asked.length;

// First compiles under `next dev` can be slow, so page transitions get a longer wait.
const NAV = { timeout: 60_000 };
test.describe.configure({ timeout: 300_000 });

async function skipBoot(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem("sb-boot", "1")); // the home boot sequence has its own spec
}

async function expectNoAxeViolations(page: Page) {
  // Next drops the title for a moment while it refreshes after a save.
  await page.waitForTimeout(500);
  await expect(page).toHaveTitle(/\S/);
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

/** The question on screen. Questions and options are in a new order on every attempt. */
async function currentQuestion(page: Page): Promise<Q> {
  const prompt = await page.locator(".qz-card legend").innerText();
  const scenario = await page.locator(".qz-scen").innerText();
  const q = quiz.questions.find((x) => x.prompt === prompt && x.scenario === scenario);
  if (!q) throw new Error(`No question with the prompt "${prompt}"`);
  return q;
}

/** Takes the whole U1 quiz, missing only the question about what the agent read. Returns the order it came in. */
async function takeQuiz(page: Page) {
  const seen: string[] = [];
  await page.goto("/m/u1-agent-craft/quiz");
  await page.getByRole("button", { name: /(Start|Retake) quiz/ }).click(NAV);
  await expect(page.getByRole("heading", { name: `Question 1 of ${N}` })).toBeFocused();
  await expectNoAxeViolations(page);

  for (let i = 0; i < N; i++) {
    await expect(page.getByRole("heading", { name: `Question ${i + 1} of ${N}` })).toBeVisible();
    const q = await currentQuestion(page);
    seen.push(q.id);
    await expect(page.getByText("u1.", { exact: false })).toHaveCount(0); // no objective codes
    const correct = q.id !== MISSED;
    await answer(page, q, correct);
    const feedback = page.getByRole("heading", { name: correct ? "Correct." : "Not quite." });
    await expect(feedback).toBeFocused();
    if (q.type !== "rank") {
      // Each explanation is still next to its own option.
      for (const o of q.options) await expect(page.locator(".qz-op", { hasText: o.why })).toContainText(o.text);
    }
    if (i === 0 || q.type === "rank" || q.type === "multi") {
      await expectNoAxeViolations(page);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/quiz-${q.type}-${i + 1}.png`, fullPage: true });
    }
    await page.getByRole("button", { name: i === N - 1 ? "See results" : "Next question" }).click();
  }

  await expect(page.getByRole("heading", { name: "Results" })).toBeFocused();
  await expect(page.getByText(`${Math.round(((N - 1) / N) * 100)}%`)).toBeVisible();
  await expect(page.getByText(/Passed\./)).toBeVisible();
  const loopRow = page.getByRole("row", { name: /Look back at what an agent did/ });
  await expect(loopRow).toContainText("0 / 1");
  const briefRow = page.getByRole("row", { name: /Tell an agent what you want/ });
  await expect(briefRow).toContainText("2 / 2");
  // Mastery comes from the server after the last answer.
  await expect(briefRow).toContainText("Proficient", NAV);
  // Only the missed question links back to its lesson.
  const back = page.getByRole("link", { name: /^Go back to/ });
  await expect(back).toHaveCount(1);
  await expect(back).toHaveAttribute("href", LESSON);
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/quiz-results.png`, fullPage: true });
  return seen;
}

test("a check answer is restored after reload, and can be retried", async ({ page }) => {
  await skipBoot(page);
  await page.goto(LESSON);
  const check = page.locator("fieldset", { hasText: "it only opened two of the six files" });
  await expect(page.locator("#main")).toBeVisible(NAV);
  await expect(check).toBeVisible(NAV);

  await check.getByText("Ask it to open the other four", { exact: false }).click();
  await check.getByText("Unsure", { exact: true }).click();
  await saving(page, () => check.getByRole("button", { name: "Check answer" }).click());
  await expect(check.getByRole("heading", { name: "Correct." })).toBeFocused();

  await page.reload();
  await expect(check.getByRole("heading", { name: "Correct." })).toBeVisible();
  await expect(check.getByText("Saved answer · Unsure")).toBeVisible();
  await expect(check.getByRole("radio", { name: /open the other four/ })).toBeChecked();
  await expect(check.getByRole("radio", { name: /open the other four/ })).toBeDisabled();
  if (SHOTS) await check.screenshot({ path: `${SHOTS}/check-restored-dark.png` });

  // Try again clears the answer and records a new attempt.
  await check.getByRole("button", { name: "Try again" }).click();
  await expect(check.getByRole("radio").first()).toBeFocused();
  await expect(check.getByRole("button", { name: "Check answer" })).toBeDisabled();
  await check.getByText("Ask it if it's sure about all six contracts", { exact: true }).click();
  await check.getByText("Sure", { exact: true }).click();
  await saving(page, () => check.getByRole("button", { name: "Check answer" }).click());
  await expect(check.getByRole("heading", { name: "Not quite." })).toBeFocused();

  await page.reload();
  await expect(check.getByRole("heading", { name: "Not quite." })).toBeVisible();
  await expect(check.getByText("Saved answer · Sure")).toBeVisible();
});

test("the module quiz runs end to end, and mastery shows on the module page and dashboard", async ({ page }) => {
  await skipBoot(page);
  await page.goto("/m/u1-agent-craft");
  await expect(page.getByRole("listitem").filter({ hasText: "u1.brief" })).toContainText("Not started", NAV);
  await page.getByRole("link", { name: /Module quiz/ }).click();
  await expect(page.getByRole("heading", { name: "Before you start" })).toBeVisible(NAV);
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/quiz-intro-dark.png`, fullPage: true });

  const seen = await takeQuiz(page);
  expect(seen).not.toEqual(asked.map((q) => q.id));
  expect([...seen].sort()).toEqual(asked.map((q) => q.id).sort());
  await expect(page.getByRole("row", { name: /Tell an agent what you want/ })).toContainText("Not started → Proficient");

  await page.getByRole("link", { name: "Back to module" }).click();
  await expect(page).toHaveURL(/\/m\/u1-agent-craft$/, NAV);
  await expect(page.getByRole("listitem").filter({ hasText: "u1.brief" })).toContainText("Proficient", NAV);
  await expect(page.getByRole("listitem").filter({ hasText: "u1.plan" })).toContainText("Not started");
  await expect(page.getByRole("link", { name: /Module quiz/ })).toContainText(`Last · ${N - 1}/${N}`);
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/module-mastery-dark.png`, fullPage: true });

  await page.goto("/");
  await page.getByRole("navigation", { name: "Main menu" }).getByRole("link", { name: /^Progress/ }).focus();
  await expect(page.getByRole("region", { name: "Progress" })).toContainText(/3 of \d+ objectives\s+Proficient\+/, NAV);
  // The deck shows the focus module's gauges (the module of the lesson opened last).
  await expect(page.locator("#deck").getByRole("heading", { name: /mastery/ })).toBeVisible();
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/dashboard-mastery-dark.png`, fullPage: true });
});
