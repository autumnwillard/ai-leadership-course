import { existsSync } from "node:fs";
import { createClient } from "@libsql/client";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { coreFor, LESSONS } from "./course";

// Missions, /map (DESIGN.md §5.6): the lesson to pick up, jump links to each block, then every
// block, module and lesson as plain links. Progress is seeded in the test DB only, and removed
// after each test, so every test starts as a new learner.

const SHOTS = process.env.SHOT_DIR;
const NAV = { timeout: 60_000 };
const DONE = "u1-agent-craft/01-the-agent-loop-felt";
const NOW = "u1-agent-craft/02-goal-a-way-to-check-it";

async function sql(statements: { sql: string; args?: (string | number)[] }[]) {
  const db = createClient({ url: "file:data/test.db", timeout: 5000 });
  try {
    for (const s of statements) await db.execute(s);
  } finally {
    db.close();
  }
}

const seeded = new Set<string>();
async function seed(rows: [key: string, status: "started" | "completed"][]) {
  const now = Date.now();
  for (const [key] of rows) seeded.add(key);
  await sql(
    rows.map(([key, status], i) => ({
      sql: "INSERT OR REPLACE INTO lesson_progress (lesson_key, status, started_at, completed_at) VALUES (?, ?, ?, " + (status === "completed" ? "?)" : "NULL)"),
      args: status === "completed" ? [key, status, now + i, now + i] : [key, status, now + i],
    })),
  );
}

test.beforeAll(async ({ browser }) => {
  // The first request migrates the test DB.
  const page = await browser.newPage();
  await page.goto("/map");
  await expect(pick(page)).toBeVisible(NAV);
  await page.close();
  await sql([{ sql: "DELETE FROM lesson_progress" }]); // lessons that earlier specs left open
});

// First compiles under `next dev` are slow.
test.beforeEach(() => test.slow());

test.afterEach(async () => {
  await sql([...seeded].map((key) => ({ sql: "DELETE FROM lesson_progress WHERE lesson_key = ?", args: [key] })));
  await sql([{ sql: "DELETE FROM settings WHERE key = 'track'" }]);
  seeded.clear();
});

async function open(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem("sb-boot", "1"));
  await page.goto("/map");
  await expect(pick(page)).toBeVisible(NAV);
}

const pick = (page: Page) => page.getByRole("region", { name: /^(Start with this lesson|Pick up here|All caught up)$/ });
const mod = (page: Page, name: RegExp) => page.getByRole("article").filter({ has: page.getByRole("heading", { level: 3, name }) });

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

test("a new learner is told where to start", async ({ page }) => {
  await open(page);
  await expect(page).toHaveTitle(/Missions/);
  await expect(page.getByRole("heading", { level: 1, name: "Missions" })).toBeVisible();
  await expect(page.locator(".m-count")).toHaveText(/^0 of \d+ core lessons done$/);
  const strip = page.getByRole("region", { name: "Start with this lesson" });
  await expect(strip).toContainText(/U0\.1\s*Do one of your own jobs/);
  await expect(strip).toContainText(/\d+ min/);
  await expect(strip.getByRole("link")).toHaveCount(1);
  const current = page.getByRole("article").locator("[aria-current]");
  await expect(current).toHaveCount(1);
  await expect(current).toContainText("Up next");
  await strip.getByRole("link", { name: "Start U0.1" }).click();
  await expect(page).toHaveURL(/\/m\/u0-start-here\/04-/, NAV);
});

test("a returning learner continues the lesson in progress", async ({ page }) => {
  await seed([[DONE, "completed"], [NOW, "started"]]);
  await open(page);
  await expect(page.locator(".m-count")).toHaveText(/^1 of \d+ core lessons done$/);
  const strip = page.getByRole("region", { name: "Pick up here" });
  await expect(strip).toContainText("In progress");
  await expect(strip.getByRole("link", { name: "Continue U1.2" })).toHaveAttribute("href", `/m/${NOW}`);

  const u1 = mod(page, /^U1/);
  await expect(u1).toContainText(/1 of 4 core lessons done/);
  await expect(u1.locator(`a[href="/m/${DONE}"]`)).toContainText("Completed");
  const current = page.getByRole("article").locator("[aria-current]");
  await expect(current).toHaveCount(1);
  await expect(current).toHaveAttribute("href", `/m/${NOW}`);
  await expect(current.locator(".chip-signal")).toHaveText("In progress");
});

test("after a finished lesson, the next one in order is up", async ({ page }) => {
  await seed([[DONE, "completed"]]);
  await open(page);
  await expect(page.getByRole("region", { name: "Pick up here" }).getByRole("link", { name: "Start U1.2" })).toBeVisible();
});

test("with every core lesson done, the strip points to Review", async ({ page }) => {
  await open(page);
  await sql([{ sql: "INSERT OR REPLACE INTO settings (key, value) VALUES ('track', ?)", args: [JSON.stringify("engineering")] }]);
  await seed(coreFor("engineering").map((l) => [l.key, "completed"]));
  await page.reload();
  const strip = page.getByRole("region", { name: "All caught up" });
  await expect(strip).toContainText("finished the core path", NAV);
  await expect(strip.getByRole("link", { name: "Go to Review" })).toHaveAttribute("href", "/review");
  await expect(page.getByRole("article").locator("[aria-current]")).toHaveCount(0);
});

test("deeper lessons say so, are never up next, and can be continued", async ({ page }) => {
  await open(page);
  await expect(page.locator(".m-opt ~ .m-rows .m-row")).toHaveCount(LESSONS.filter((l) => l.deeper).length);
  await expect(mod(page, /^U1/).locator(".m-opt ~ .m-rows .m-row-code")).toHaveText(["U1.5", "U1.6"]);
  await seed([[DONE, "completed"], [NOW, "completed"]]);
  await page.reload();
  await expect(pick(page).getByRole("link", { name: "Start U1.3" })).toBeVisible(NAV);
  await seed([["u1-agent-craft/03-context-that-persists", "started"]]);
  await sql([{ sql: "UPDATE lesson_progress SET started_at = started_at + 1000 WHERE status = 'started'" }]);
  await page.reload();
  await expect(pick(page).getByRole("link", { name: "Continue U1.5" })).toBeVisible(NAV);
});

for (const width of [1280, 390]) {
  test(`jump links land each block clear of the top bar at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    const links = page.getByRole("navigation", { name: "Jump to" }).getByRole("link");
    const n = await links.count();
    expect(n).toBeGreaterThan(1);
    for (let i = 0; i < n; i++) {
      const link = links.nth(i);
      await expect(link).toHaveAccessibleName(/(\d+\/\d+ done|Coming later)$/);
      const id = (await link.getAttribute("href"))!.slice(1);
      await link.click();
      await expect(page).toHaveURL(new RegExp(`#${id}$`));
      const heading = page.locator(`#${id}-h`);
      await expect(heading).toBeInViewport();
      const gap = await heading.evaluate((h) => h.getBoundingClientRect().top - document.querySelector(".topbar")!.getBoundingClientRect().bottom);
      expect(gap, `${id} hidden by the top bar`).toBeGreaterThanOrEqual(0);
    }
  });
}

test("every lesson is one link in course order, and modules link to their page", async ({ page }) => {
  await open(page);
  const rows = page.locator(".m-row");
  await expect(rows).toHaveCount(LESSONS.length);
  const heights = await rows.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(40);
  await expect(mod(page, /^U1/).locator(".m-row-code")).toHaveText(["U1.1", "U1.2", "U1.3", "U1.4", "U1.5", "U1.6"]);

  await mod(page, /^U1/).getByRole("link", { name: /Watch an agent work/ }).click();
  await expect(page).toHaveURL(new RegExp(`/m/${DONE}$`), NAV);
  await page.goto("/map");
  await mod(page, /^E2/).getByRole("link", { name: /^E2 / }).click();
  await expect(page).toHaveURL(/\/m\/e2-[^/]+$/, NAV);
});

test("lessons not written yet say so, once per module when none are", async ({ page }) => {
  await open(page);
  let unwritten = 0;
  for (const m of await page.getByRole("article").all()) {
    const hrefs = await m.locator(".m-row").evaluateAll((els) => els.map((e) => e.getAttribute("href")!));
    const missing = hrefs.filter((h) => !existsSync(`content/modules/${h.replace("/m/", "")}.mdx`));
    unwritten += missing.length;
    const label = m.getByText("Coming later", { exact: true });
    if (missing.length === hrefs.length) {
      await expect(label).toHaveCount(1);
      await expect(m.locator(".m-row").getByText("Coming later")).toHaveCount(0);
    } else {
      await expect(label).toHaveCount(missing.length);
      for (const h of missing) await expect(m.locator(`a[href="${h}"]`)).toContainText("Coming later");
    }
  }
  if (unwritten) await expect(page.getByText(`${unwritten} more lessons are planned`)).toBeVisible();
});

test("keyboard: strip, jump links, then modules and lessons in order", async ({ page }) => {
  await open(page);
  const start = pick(page).getByRole("link");
  await start.focus();
  const jumps = page.getByRole("navigation", { name: "Jump to" }).getByRole("link");
  const n = await jumps.count();
  for (let i = 0; i < n; i++) {
    await page.keyboard.press("Tab");
    await expect(jumps.nth(i)).toBeFocused();
  }
  const first = page.getByRole("article").first().getByRole("link");
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press("Tab");
    await expect(first.nth(i)).toBeFocused();
  }
  expect(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle)).not.toBe("none");

  // A jump link moves the tab order with it.
  await jumps.nth(1).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#judge$/);
  await page.keyboard.press("Tab");
  await expect(mod(page, /^J1/).getByRole("link").first()).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/m\/j1-[^/]+\/01-/, NAV);
});

for (const width of [1280, 390]) {
  test(`passes axe and fits at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/map-new-${width}.png` });
    await seed([[DONE, "completed"], [NOW, "started"]]);
    await page.reload();
    await expect(page.getByRole("region", { name: "Pick up here" })).toBeVisible(NAV);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow, "page scrolls sideways").toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
    if (SHOTS) {
      await page.screenshot({ path: `${SHOTS}/map-top-${width}.png` });
      await page.screenshot({ path: `${SHOTS}/map-${width}.png`, fullPage: true });
    }
  });
}
