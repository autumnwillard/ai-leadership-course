import { readFileSync } from "node:fs";
import { createClient } from "@libsql/client";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { parse } from "yaml";
import { CORE } from "./course";

// A passed quiz stays passed after a worse retake, everywhere its result shows.

const SHOTS = process.env.SHOT_DIR;
const NAV = { timeout: 60_000 };
const LESSON = "u1-agent-craft/01-the-agent-loop-felt";

type Q = { id: string; objective: string; prompt: string; scenario: string; type: string; options?: { text: string; correct?: boolean }[] };
const quiz = parse(readFileSync("content/modules/u1-agent-craft/quiz.yaml", "utf8")) as { questions: Q[] };
const inCore = new Set(CORE.flatMap((l) => l.objectives));
const asked = quiz.questions.filter((q) => inCore.has(q.objective));
const N = asked.length;

async function sql(...statements: { sql: string; args?: (string | number)[] }[]) {
  const db = createClient({ url: "file:data/test.db", timeout: 5000 });
  try {
    for (const s of statements) await db.execute({ sql: s.sql, args: s.args ?? [] });
  } finally {
    db.close();
  }
}
const clear = () => sql({ sql: "DELETE FROM attempts WHERE item_id LIKE 'u1.q.%'" }, { sql: "DELETE FROM lesson_progress" }, { sql: "DELETE FROM activity" });

/** One run through the quiz with this many right, `ago` minutes back. Fewer `answered` than N leaves it unfinished. */
const addRun = (run: string, correct: number, ago: number, answered = N) =>
  sql(
    ...asked.slice(0, answered).map((q, i) => ({
      sql: "INSERT INTO attempts (item_id, objective_id, source, correct, confidence, answer, at) VALUES (?, ?, 'quiz', ?, 'guess', ?, ?)",
      args: [q.id, q.objective, i < correct ? 1 : 0, JSON.stringify({ run, value: 0, of: N }), Date.now() - ago * 60_000],
    })),
  );

test.describe.configure({ mode: "serial" });
test.beforeEach(async ({ page }) => {
  test.slow(); // first compiles under `next dev`
  await page.addInitScript(() => sessionStorage.setItem("sb-boot", "1"));
  await page.goto("/settings");
  await expect(page.locator("#main")).toBeVisible(NAV);
  await page.goto("/map"); // migrates the database
  await expect(page.locator(".m-count")).toBeVisible(NAV);
  await clear();
  // Home shows the quiz of the module opened last.
  await sql({ sql: "INSERT INTO lesson_progress (lesson_key, status, step, started_at) VALUES (?, 'started', 1, ?)", args: [LESSON, Date.now()] });
});
test.afterAll(clear);

async function check(page: Page, name: string) {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(1000); // fades, and the title after a refresh
    await expect(page).toHaveTitle(/\S/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${name} scrolls sideways at ${width}`).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${width}.png`, fullPage: true });
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}

const entry = (page: Page) => page.getByRole("link", { name: /Module quiz/ });

test("a pass survives a worse retake on the module page, quiz intro, home and results", async ({ page }) => {
  await addRun("first", N, 60);
  await addRun("second", 1, 30);

  await page.goto("/m/u1-agent-craft");
  await expect(entry(page)).toContainText(`Passed: best ${N}/${N}, last 1/${N}`, NAV);
  await check(page, "quiz-pass-module");

  await page.goto("/");
  await expect(page.locator("#deck")).toContainText(`U1 quiz passed: best ${N}/${N}, last 1/${N}`, NAV);
  const progress = page.getByRole("navigation", { name: "Main menu" }).getByRole("link", { name: /^Progress/ });
  await expect(progress).toContainText("U1 quiz passed");
  await progress.focus();
  await expect(page.getByRole("region", { name: "Progress" })).toContainText(`U1 quiz passed: best ${N}/${N}, last 1/${N}.`);
  await check(page, "quiz-pass-home");

  await page.goto("/m/u1-agent-craft/quiz");
  const intro = page.locator(".qz-intro");
  await expect(intro).toContainText("You've passed this quiz.", NAV);
  await expect(intro.locator(".qz-stats > div", { hasText: "Best result" })).toContainText(`${N} / ${N}`);
  await expect(intro.locator(".qz-stats > div", { hasText: "Last result" })).toContainText(`1 / ${N}`);
  await check(page, "quiz-pass-intro");

  // Retake it and miss everything.
  await page.getByRole("button", { name: "Retake quiz" }).click();
  for (let i = 0; i < N; i++) {
    await expect(page.getByRole("heading", { name: `Question ${i + 1} of ${N}` })).toBeVisible(NAV);
    const prompt = await page.locator(".qz-card legend").innerText();
    const scenario = await page.locator(".qz-scen").innerText();
    const q = asked.find((x) => x.prompt === prompt && x.scenario === scenario)!;
    // A ranking question never starts in the right order.
    if (q.options) await page.getByText(q.options.find((o) => !o.correct)!.text, { exact: true }).click();
    await page.getByText("Guess", { exact: true }).click();
    await page.getByRole("button", { name: "Check answer" }).click();
    await page.getByRole("button", { name: i === N - 1 ? "See results" : "Next question" }).click(NAV);
  }
  await expect(page.getByRole("heading", { name: "Results" })).toBeFocused();
  await expect(page.locator(".qz-score")).toContainText("You've still passed this quiz.");
  await expect(page.locator(".qz-score")).toContainText(`Your best result is ${N} / ${N}.`);
  await check(page, "quiz-pass-results");

  await page.getByRole("link", { name: "Back to module" }).click();
  await expect(entry(page)).toContainText(`Passed: best ${N}/${N}, last 0/${N}`, NAV);
});

test("an unfinished run doesn't count, and a quiz nobody passed says so", async ({ page }) => {
  await addRun("unfinished", N - 1, 10, N - 1);
  await page.goto("/m/u1-agent-craft");
  await expect(entry(page)).toContainText("80% to pass", NAV);
  await expect(entry(page)).not.toContainText(/passed/i);
  await page.goto("/");
  await expect(page.locator("#deck")).toContainText("No quiz finished yet", NAV);

  await addRun("failed", 2, 5);
  await addRun("worse", 1, 2);
  await page.goto("/m/u1-agent-craft");
  await expect(entry(page)).toContainText(`Not passed yet: best 2/${N}, last 1/${N}`, NAV);
  await page.goto("/m/u1-agent-craft/quiz");
  await expect(page.locator(".qz-intro")).toContainText("Best result", NAV);
  await expect(page.locator(".qz-intro")).not.toContainText("You've passed");
});
