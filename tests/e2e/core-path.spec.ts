import { createClient } from "@libsql/client";
import { expect, test, type Locator, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { CORE, coreFor, PLANNED, WRITTEN } from "./course";

// The core path (lib/path.ts) beyond the map: a deeper lesson's page, the quiz it adds questions to,
// home after a week away and at the end of the path, and "I can't run a terminal".

const SHOTS = process.env.SHOT_DIR;
const NAV = { timeout: 60_000 };
const DAY = 86_400_000;
const TERMINAL_ONLY = "u1-agent-craft/05-off-the-rails";
const DEEPER = "u1-agent-craft/03-context-that-persists";
const FIRST = ["u0-start-here/04-do-one-of-your-own-jobs", "u0-start-here/00-what-ai-is", "u0-start-here/03-meet-larkspur", "u1-agent-craft/01-the-agent-loop-felt"];

async function sql(statements: { sql: string; args?: (string | number | null)[] }[]) {
  const db = createClient({ url: "file:data/test.db", timeout: 5000 });
  try {
    for (const s of statements) await db.execute({ sql: s.sql, args: s.args ?? [] });
  } finally {
    db.close();
  }
}
const ENGINEERING = coreFor("engineering");
const chooseEngineering = () => sql([{ sql: "INSERT OR REPLACE INTO settings (key, value) VALUES ('track', ?)", args: [JSON.stringify("engineering")] }]);
const clear = () => sql([{ sql: "DELETE FROM settings WHERE key = 'track'" }, { sql: "DELETE FROM lesson_progress" }, { sql: "DELETE FROM activity" }]).catch(() => {}); // no tables before the first request

/** Lessons in the order they were opened, the last one `ago` days back. A step means it isn't finished. */
const seed = (rows: [key: string, step?: number][], ago = 0) =>
  sql(
    rows.map(([key, step], i) => {
      const at = Date.now() - ago * DAY - (rows.length - i) * 60_000;
      return {
        sql: "INSERT OR REPLACE INTO lesson_progress (lesson_key, status, step, started_at, completed_at) VALUES (?, ?, ?, ?, ?)",
        args: [key, step === undefined ? "completed" : "started", step ?? 3, at, step === undefined ? at : null],
      };
    }),
  );

test.describe.configure({ mode: "serial" });
test.beforeEach(async ({ page }) => {
  test.slow(); // first compiles under `next dev`
  await page.addInitScript(() => sessionStorage.setItem("sb-boot", "1"));
  await page.goto("/settings");
  await clear();
});
test.afterAll(clear);

const readout = (page: Page) => page.locator("section.gm-read");
// While the page streams in, a hidden copy of the header can be in the document too.
const meta = (page: Page) => page.locator(".lsn-meta").filter({ visible: true });

async function check(page: Page, name: string, show?: Locator) {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await show?.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700); // fades, and the title after a refresh
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${name} scrolls sideways at ${width}`).toBeLessThanOrEqual(0);
    // Next drops the title for a moment while it refreshes after a save.
    await page.waitForTimeout(500);
    await expect(page).toHaveTitle(/\S/);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${width}.png` });
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}

test("an optional lesson is labelled, goes on to the next one, and offers the others by keyboard", async ({ page }) => {
  await page.goto(`/m/${DEEPER}`);
  await expect(meta(page)).toContainText("Optional", NAV);
  await expect(meta(page)).toContainText(/\d+ min \+ \d+ min lab/);
  await expect(page.getByRole("link", { name: "Next lesson" })).toHaveAttribute("href", "/m/u1-agent-craft/04-plan-first-then-execute");
  await check(page, "deeper-lesson");

  const more = page.locator("details", { hasText: "1 optional lesson in U1" });
  await more.locator("summary").focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(more.getByRole("link", { name: /^U1\.6 / })).toBeFocused();
  await check(page, "deeper-links", more);

  await page.goto(`/m/${FIRST[3]}`);
  await expect(meta(page)).toBeVisible(NAV);
  await expect(meta(page)).not.toContainText("Optional");

  // The last core lesson shows them, and Next goes past them.
  await page.goto("/m/u1-agent-craft/06-review-output-fast");
  const offer = page.locator("details", { hasText: "2 optional lessons in U1" });
  await expect(offer.getByRole("link")).toHaveCount(2, NAV);
  await expect(offer.getByRole("link").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Next lesson" })).toHaveAttribute("href", "/m/u2-your-work-with-agents/07-your-agent-setup");
  await check(page, "optional-offer", offer);
});

test("finishing a deeper lesson adds its questions to the module quiz", async ({ page }) => {
  const count = page.locator(".qz-stats dd").first();
  await page.goto("/m/u1-agent-craft/quiz");
  const before = Number(await count.innerText(NAV));
  await expect(page.locator(".qz-intro")).toContainText("about the core lessons");
  await seed([[DEEPER]]);
  await page.reload();
  await expect.poll(async () => Number(await count.innerText()), NAV).toBeGreaterThan(before);
});

test("home says who it's for, how long it is and what's still planned", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".home-intro")).toContainText("For product and engineering managers", NAV);
  await expect(page.locator(".home-intro")).toContainText(new RegExp(`${CORE.length} lessons, about [\\d.]+ hours`));
  if (PLANNED) await expect(page.locator(".home-intro")).toContainText(`${PLANNED} more lessons are planned`);
  else await expect(page.locator(".home-intro")).not.toContainText("planned");
  await check(page, "home-new");
});

test("after a core lesson home goes on along the path, and finishing the module's core ones finishes it", async ({ page }) => {
  await seed([...FIRST.map((k): [string] => [k]), [CORE[4].key, 2]]);
  await page.goto("/");
  await expect(readout(page)).toContainText("Current mission", NAV);
  await expect(readout(page)).toContainText("Resume");
  await check(page, "home-active");

  await seed([[CORE[4].key]]);
  await page.reload();
  await expect(readout(page).getByRole("link", { name: "Start" })).toHaveAttribute("href", "/m/u1-agent-craft/05-off-the-rails", NAV);
  await expect(readout(page).getByRole("link", { name: "2 optional lessons in U1" })).toBeVisible();
  await seed([["u1-agent-craft/05-off-the-rails"], ["u1-agent-craft/06-review-output-fast"]]);
  await page.reload();
  await expect(readout(page).getByRole("heading", { name: "Module complete" })).toBeVisible(NAV);
});

test("after a week away home says where they were and shows up to three cards due", async ({ page }) => {
  await seed([...FIRST.map((k): [string] => [k]), [CORE[4].key, 2]], 6);
  await page.goto("/");
  await expect(readout(page).getByRole("heading", { name: "Current mission" })).toBeVisible(NAV);

  await seed([...FIRST.map((k): [string] => [k]), [CORE[4].key, 2]], 9);
  await page.reload();
  await expect(readout(page).getByRole("heading", { name: "Welcome back" })).toBeVisible(NAV);
  await expect(readout(page)).toContainText(/You were on step 3 of \d+: \S/);
  await expect(readout(page).getByRole("link", { name: "Resume" })).toHaveAttribute("href", `/m/${CORE[4].key}`);
  const cards = await readout(page).getByRole("listitem").count();
  expect(cards).toBeGreaterThan(0);
  expect(cards).toBeLessThanOrEqual(3);
  await expect(readout(page).getByRole("link", { name: /^Review \d+ cards?$/ })).toHaveAttribute("href", "/review");
  await check(page, "home-away");
});

test("the course is complete when the core path is", async ({ page }) => {
  await chooseEngineering();
  await seed(ENGINEERING.map((l): [string] => [l.key]));
  await page.goto("/");
  await expect(readout(page).getByRole("heading", { name: "Course complete" })).toBeVisible(NAV);
  await expect(readout(page)).toContainText(`All ${ENGINEERING.length} core lessons done`);
  await check(page, "home-done");
});

test("any two capstones finish the course", async ({ page }) => {
  const caps = WRITTEN.filter((l) => l.pick);
  await chooseEngineering();
  const others = ENGINEERING.filter((l) => !l.pick);
  await seed([...others, caps[3]].map((l): [string] => [l.key]));
  await page.goto("/m/capstones");
  await expect(page.getByText("1/2 lessons done")).toBeVisible(NAV);
  await expect(page.locator(".mod-stats")).toContainText("pick 2 of 4 lessons");
  await check(page, "capstones");
  await seed([[caps[2].key]]);
  await page.goto("/map");
  await expect(page.getByRole("region", { name: "All caught up" })).toBeVisible(NAV);
  await expect(page.locator(".m-count")).toContainText(`${ENGINEERING.length} of ${ENGINEERING.length} core lessons done`);
  await expect(page.locator("#capstone")).toContainText("2 of 2 done");
  await page.goto("/m/capstones");
  await expect(page.getByText("2/2 lessons done")).toBeVisible(NAV);
  await expect(page.locator(".mod-act")).toHaveCount(0);
});

test("“I can't run a terminal” hides terminal labs and their time, stays on, and each lab can still be opened", async ({ page }) => {
  await page.goto("/m/u0-start-here/00-what-ai-is");
  const toggle = page.getByRole("switch", { name: "I can’t run a terminal" });
  await expect(toggle).toHaveAttribute("aria-checked", "false", NAV);
  await page.waitForLoadState("networkidle");
  await toggle.focus();
  await page.keyboard.press("Space");
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await check(page, "u01-need", toggle);

  await page.goto(`/m/${TERMINAL_ONLY}`);
  const lab = page.getByRole("region", { name: "Answer an agent that stops, or stop it yourself" });
  const show = page.getByRole("button", { name: "Show the lab" });
  await expect(show).toBeVisible(NAV);
  await expect(lab).toBeHidden();
  await expect(meta(page)).not.toContainText(/min lab/, { useInnerText: true });
  await page.waitForLoadState("networkidle");
  await show.focus();
  await check(page, "lab-hidden", show);
  await page.keyboard.press("Enter");
  await expect(lab).toBeVisible();
  await expect(page.getByRole("button", { name: "Hide the lab" })).toBeFocused();

  await page.goto("/settings");
  await expect(toggle).toHaveAttribute("aria-checked", "true", NAV);
  await check(page, "settings");
  await toggle.click();
  await page.goto(`/m/${TERMINAL_ONLY}`);
  await expect(lab).toBeVisible(NAV);
  await expect(show).toBeHidden();
});
