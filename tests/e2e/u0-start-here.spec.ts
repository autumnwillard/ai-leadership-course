import { readFileSync } from "node:fs";
import { createClient } from "@libsql/client";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { parse } from "yaml";

// U0: the timeline lesson and the diagnostic, with axe and keyboard use.
const SHOTS = process.env.SHOT_DIR;
const TIMELINE = "/m/u0-start-here/01-what-changed-in-the-last-6-months";
const DIAGNOSTIC = "/m/u0-start-here/02-diagnostic";
const NAV = { timeout: 60_000 };

type Q =
  | { id: string; type: "single"; options: { text: string; correct?: boolean }[] }
  | { id: string; type: "multi"; options: { text: string; correct?: boolean }[] }
  | { id: string; type: "rank"; items: { text: string }[] };
const diagnostic = parse(readFileSync("content/modules/u0-start-here/diagnostic.yaml", "utf8")) as { questions: Q[] };
const N = diagnostic.questions.length;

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

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return errors;
}

async function expectSteps(page: Page) {
  const status = page.getByText(/^Step \d+ of \d+$/);
  await expect(status).toBeVisible(NAV);
  const total = Number((await status.textContent())?.match(/of (\d+)/)?.[1]);
  await expect(page.getByRole("region", { name: /^Step \d+ of \d+$/ })).toHaveCount(total);
}

test.describe.configure({ timeout: 240_000 });

test("U0.2 timeline: sourced events, keyboard lane filter, checks, axe", async ({ page }) => {
  const errors = collectErrors(page);
  // Pin "today" so the Today marker and the Ahead label are deterministic.
  await page.clock.setFixedTime(new Date("2026-11-05T12:00:00"));
  const res = await page.goto(TIMELINE);
  expect(res?.status()).toBe(200);
  await expect(page.getByText("Coming later")).toHaveCount(0);
  await expectSteps(page);

  const timeline = page.getByRole("region", { name: "May to December 2026" });
  await expect(timeline).toBeVisible();
  const events = timeline.locator("li:has(> a)");
  const total = await events.count();
  expect(total).toBeGreaterThanOrEqual(20);
  // Every event shows a machine-readable date and links its source.
  await expect(timeline.locator("li:has(> a) time")).toHaveCount(total);
  await expect(timeline.getByRole("link", { name: /^Source: .*opens in a new tab/ })).toHaveCount(total);
  await expect(timeline.getByText("Today · Nov 5, 2026")).toBeVisible();
  const deadline = events.filter({ hasText: "EU duty to mark AI-generated content reaches older systems" });
  await expect(deadline.getByText("Ahead")).toBeVisible();
  await expect(deadline.locator("time")).toHaveAttribute("datetime", "2026-12-02");

  // Keyboard: Tab from "All" to the Rules lane and press Space.
  const all = timeline.getByRole("button", { name: /^All/ });
  await expect(all).toHaveAttribute("aria-pressed", "true");
  await all.focus();
  await page.keyboard.press("Tab"); // Models
  await page.keyboard.press("Tab"); // Agents and tools
  await page.keyboard.press("Tab"); // Adoption
  await page.keyboard.press("Tab"); // Rules and risk
  const rules = timeline.getByRole("button", { name: /^Rules and risk/ });
  await expect(rules).toBeFocused();
  await page.keyboard.press("Space");
  await expect(rules).toHaveAttribute("aria-pressed", "true");
  await expect(all).toHaveAttribute("aria-pressed", "false");
  const shown = await events.count();
  expect(shown).toBeLessThan(total);
  await expect(timeline.getByRole("status")).toHaveText(`Showing ${shown} of ${total} events: Rules and risk.`);
  await expect(events.filter({ hasNotText: "Rules and risk" })).toHaveCount(0);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(all).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(events).toHaveCount(total);

  // Checks.
  const graded = page.locator("fieldset", { has: page.getByRole("button", { name: "Check answer" }) });
  const nChecks = await graded.count();
  expect(nChecks).toBeGreaterThanOrEqual(2);
  for (let i = 0; i < nChecks; i++) {
    const check = graded.first();
    await check.locator("label").nth(1).click();
    await check.getByText("Sure", { exact: true }).click();
    await check.getByRole("button", { name: "Check answer" }).click();
  }
  await expect(page.getByRole("heading", { name: /Correct\.|Not quite\./ })).toHaveCount(nChecks);

  const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.ok());
  await page.getByRole("button", { name: "Mark complete" }).click();
  await saved;
  await expect(page.getByText("Lesson complete")).toBeVisible();
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/u0-timeline-dark.png`, fullPage: true });

  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByText("Lesson complete")).toBeVisible(NAV);
  await expect(timeline).toBeVisible();
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/u0-timeline-reloaded.png`, fullPage: true });
  expect(errors).toEqual([]);
});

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
    const down = page.getByRole("button", { name: `Move down: ${worst}` });
    while (await down.isEnabled()) await down.click();
    if (!correct) await page.getByRole("button", { name: `Move down: ${best}` }).click();
  }
  await page.getByText("Sure", { exact: true }).click();
  await page.getByRole("button", { name: "Check answer" }).click();
}

test("U0.3 diagnostic: keyboard, recommendations, no mastery, badges on map and dashboard", async ({ page }) => {
  const errors = collectErrors(page);
  await skipBoot(page);
  await page.goto(DIAGNOSTIC);
  const start = page.getByRole("button", { name: /(Start|Retake) diagnostic/ });
  await expect(start).toBeVisible(NAV);
  await expect(page.getByText("Pass mark")).toHaveCount(0);
  await expectNoAxeViolations(page);

  // Start and answer the first question with the keyboard only.
  await start.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: `Question 1 of ${N}` })).toBeFocused();
  const first = diagnostic.questions[0];
  if (first.type !== "single") throw new Error("expected the first diagnostic question to be single-answer");
  // Miss it while sure: a confident miss puts its modules first.
  const wrongText = first.options.find((o) => !o.correct)!.text;
  await page.getByRole("radio", { name: new RegExp(wrongText.slice(0, 30).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) }).focus();
  await page.keyboard.press("Space");
  await page.getByRole("radio", { name: "Sure", exact: true }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Check answer" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Not quite." })).toBeFocused();
  await expectNoAxeViolations(page);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Next question" })).toBeFocused();
  await page.keyboard.press("Enter");

  for (const [i, q] of diagnostic.questions.entries()) {
    if (i === 0) continue;
    await expect(page.getByRole("heading", { name: `Question ${i + 1} of ${N}` })).toBeFocused();
    await answer(page, q, true);
    await expect(page.getByRole("heading", { name: "Correct." })).toBeFocused();
    if (q.type !== "single") await expectNoAxeViolations(page);
    await page.getByRole("button", { name: i === N - 1 ? "See results" : "Next question" }).click();
  }

  await expect(page.getByRole("heading", { name: "Results" })).toBeFocused();
  await expect(page.getByText(`${N - 1} of ${N}`)).toBeVisible();
  // Four modules had a confident miss; three are suggested, in course order, each with a reason and a way in.
  const list = page.locator("div", { has: page.getByRole("heading", { name: "Where to start" }) }).last();
  const items = list.getByRole("listitem");
  await expect(items).toHaveCount(3);
  for (const [i, m] of ["U1", "U2", "P2"].entries()) {
    await expect(items.nth(i)).toContainText(m);
    await expect(items.nth(i)).toContainText("You were sure about an answer here");
  }
  await items.nth(0).getByRole("link", { name: "Open U1" }).focus();
  await page.keyboard.press("Shift+Tab");
  await expect(items.nth(0).getByRole("link", { name: "U1 Agent craft" })).toBeFocused();
  await expect(list.getByText(/skip/i)).toHaveCount(0);
  await expectNoAxeViolations(page);
  if (SHOTS) {
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.locator("#main").getByRole("heading", { name: "Results" }).scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${SHOTS}/diagnostic-result-${width}.png`, fullPage: true });
    }
  }

  // Recorded as diagnostic attempts, never with an objective, so mastery ignores them.
  const db = createClient({ url: "file:data/test.db", timeout: 5000 });
  const rows = await db.execute("SELECT source, objective_id FROM attempts WHERE item_id LIKE 'u0.d.%'");
  db.close();
  expect(rows.rows.length).toBeGreaterThanOrEqual(N);
  expect(rows.rows.every((r) => r.source === "diagnostic" && r.objective_id === null)).toBe(true);

  // The recommendation persists to the course map and dashboard.
  await page.goto("/map");
  const u1 = page.locator("article", { has: page.getByRole("link", { name: /U1\s*Agent craft/ }) });
  await expect(u1.getByText("Start here")).toBeVisible(NAV);
  const u2 = page.locator("article", { has: page.getByRole("link", { name: /U2\s*Your work/ }) });
  await expect(u2.getByText("Suggested")).toBeVisible();
  await expect(page.locator("article .chip").filter({ hasText: /Start here|Suggested|Take the quiz first/ })).toHaveCount(3);
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/u0-map-badges-dark.png`, fullPage: true });

  await page.goto("/");
  await page.getByRole("navigation", { name: "Main menu" }).getByRole("link", { name: /^Progress/ }).focus();
  const panel = page.getByRole("region", { name: "Progress" });
  await expect(panel.getByRole("link", { name: /U1 Agent craft/ })).toBeVisible(NAV);
  await expect(panel.locator(".read-diag li")).toHaveCount(3);
  await expectNoAxeViolations(page);
  expect(errors).toEqual([]);
});
