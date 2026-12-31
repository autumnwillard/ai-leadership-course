import { existsSync } from "node:fs";
import { createClient } from "@libsql/client";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// The module page (DESIGN.md §5.6): HUD header, lesson rows with the current lesson, objective
// gauges, the quiz entry. Seeds U2 progress directly and removes it afterwards, so specs that
// run later (one worker, shared test DB) see the same state as before.
const SHOTS = process.env.SHOT_DIR;
const MOD = "/m/u2-your-work-with-agents";
const KEYS = ["u2-your-work-with-agents/01-research-and-synthesis", "u2-your-work-with-agents/02-data-analysis"];
const NAV = { timeout: 60_000 };

async function sql(statements: { sql: string; args?: (string | number)[] }[]) {
  const db = createClient({ url: "file:data/test.db", timeout: 5000 });
  try {
    for (const s of statements) await db.execute(s);
  } finally {
    db.close();
  }
}

async function skipBoot(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem("sb-boot", "1"));
}

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

test.describe.configure({ timeout: 120_000 });

test.beforeAll(async ({ browser }) => {
  // The first request migrates the test DB; then seed one done lesson and one in progress.
  const page = await browser.newPage();
  await page.goto(MOD);
  await page.close();
  const now = Date.now();
  await sql([
    { sql: "DELETE FROM lesson_progress WHERE lesson_key IN (?, ?)", args: KEYS },
    {
      sql: "INSERT INTO lesson_progress (lesson_key, status, step, started_at, completed_at) VALUES (?, 'completed', 3, ?, ?)",
      args: [KEYS[0], now - 120_000, now - 60_000],
    },
    { sql: "INSERT INTO lesson_progress (lesson_key, status, step, started_at) VALUES (?, 'started', 1, ?)", args: [KEYS[1], now] },
  ]);
});

test.afterAll(async () => {
  await sql([{ sql: "DELETE FROM lesson_progress WHERE lesson_key IN (?, ?)", args: KEYS }]);
});

test("module page: progress, current lesson, keyboard and axe", async ({ page }) => {
  await skipBoot(page);
  await page.goto(MOD);
  const main = page.locator("#main");
  await expect(main.getByRole("heading", { level: 1 })).toContainText("U2", NAV);
  await expect(main.getByText(/block · module/)).toBeVisible();
  await expect(main.getByText("1/4 core lessons done")).toBeVisible();

  // Rows carry status as text, and the lesson in progress is the current one.
  const rows = main.getByRole("list").filter({ has: page.locator(".mod-row") }).getByRole("link");
  await expect(rows.nth(0)).toContainText("Completed");
  await expect(rows.nth(1)).toHaveAttribute("aria-current", "step");
  await expect(rows.nth(1)).toContainText("In progress");
  await expect(rows.nth(2)).not.toHaveAttribute("aria-current");
  // The optional lessons come after the four core ones, under their own heading.
  await expect(main.getByRole("heading", { name: "Optional lessons" })).toBeVisible();
  await expect(rows.nth(3)).toContainText("U2.4");
  await expect(main.locator(".mod-opt ~ .mod-rows .mod-row-code").first()).toHaveText("U2.5");

  // Keyboard: the primary action, then each lesson in order.
  const go = main.getByRole("link", { name: "Continue U2.2" });
  await go.focus();
  await expect(go).toBeFocused();
  const n = await rows.count();
  for (let i = 0; i < n; i++) {
    await page.keyboard.press("Tab");
    await expect(rows.nth(i)).toBeFocused();
  }
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
  expect(outline).not.toBe("none");

  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/module-1280.png`, fullPage: true });

  // No sideways scroll at 390px.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/module-390.png`, fullPage: true });

  // Enter on a row opens the lesson.
  await rows.nth(1).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`${KEYS[1]}$`), NAV);
});

test("module page: the quiz entry follows the lessons and opens by keyboard", async ({ page }) => {
  await skipBoot(page);
  await page.goto("/m/u1-agent-craft");
  const main = page.locator("#main");
  const rows = main.locator(".mod-row");
  await expect(rows.first()).toBeVisible(NAV);
  await rows.last().focus();
  await page.keyboard.press("Tab");
  const quiz = main.getByRole("link", { name: /Module quiz/ });
  await expect(quiz).toBeFocused();
  await expect(quiz).toContainText("80% to pass");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/m\/u1-agent-craft\/quiz$/, NAV);
});

test("module page: lessons not written yet are labelled and never up next", async ({ page }) => {
  await skipBoot(page);
  await page.goto("/m/l1-leading-adoption");
  const rows = page.locator("#main .mod-row");
  await expect(rows.first()).toBeVisible(NAV);
  const hrefs = await rows.evaluateAll((els) => els.map((e) => e.getAttribute("href")!));
  for (const [i, href] of hrefs.entries()) {
    const written = existsSync(`content/modules/${href.replace("/m/", "")}.mdx`);
    await expect(rows.nth(i).getByText("Coming later")).toHaveCount(written ? 0 : 1);
    if (!written) await expect(rows.nth(i)).not.toHaveAttribute("aria-current");
  }
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/module-unwritten-1280.png`, fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/module-unwritten-390.png`, fullPage: true });
});
