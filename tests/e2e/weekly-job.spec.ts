import { readdirSync, readFileSync } from "node:fs";
import { createClient } from "@libsql/client";
import { expect, test, type Locator, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// The weekly job (lib/job.ts): picked in Settings, shown in a lesson, asked about on home, logged on
// /answers. Everything by keyboard, on a desktop and a phone. Weeks pass by moving dates in the test DB.

const SHOTS = process.env.SHOT_DIR;
const NAV = { timeout: 60_000 };
const DAY = 86_400_000;
const JOB = "My weekly status update";
const U01 = "u0-start-here/04-do-one-of-your-own-jobs";
const OTHER = "u1-agent-craft/01-the-agent-loop-felt";
const FOLDER = "u2-your-work-with-agents/07-your-agent-setup";
const REQUESTS = "u1-agent-craft/02-goal-a-way-to-check-it";

/** The first lesson with a "Your job" card. */
const root = "content/modules";
const withCard = readdirSync(root, { recursive: true, encoding: "utf8" })
  .filter((f) => f.endsWith(".mdx"))
  .sort()
  .find((f) => /^\s*<YourJob\b/m.test(readFileSync(`${root}/${f}`, "utf8")));

async function query(sql: string, args: (string | number)[] = []) {
  const db = createClient({ url: "file:data/test.db", timeout: 5000 });
  try {
    return (await db.execute({ sql, args })).rows;
  } finally {
    db.close();
  }
}
async function clear() {
  for (const sql of ["DELETE FROM settings WHERE key IN ('job', 'job-offer')", "DELETE FROM job_checkins", "DELETE FROM lesson_progress", "DELETE FROM written_answers", "DELETE FROM activity"])
    await query(sql).catch(() => {}); // no tables before the first request
}
const set = (key: string, value: unknown) => query("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)", [key, JSON.stringify(value)]);
const pickedDaysAgo = (days: number, text = JOB) => set("job", { text, since: Date.now() - days * DAY });
const finish = (key: string) => query("INSERT OR REPLACE INTO lesson_progress VALUES (?, 'completed', 3, ?, ?)", [key, Date.now(), Date.now()]);
const checkins = () => query("SELECT job, used, fixed FROM job_checkins ORDER BY at");
/** Makes everything they've answered a week older. */
const aWeekPasses = () => query("UPDATE job_checkins SET at = at - ?", [7 * DAY]);

test.describe.configure({ timeout: 180_000 });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("sb-boot", "1"));
  await page.goto("/settings");
  await expect(field(page).or(page.locator(".myjob-job"))).toBeVisible(NAV);
  await clear();
});
test.afterAll(clear);

const field = (on: Page | Locator) => on.getByRole("textbox", { name: "One job you do every week" });
const strip = (page: Page) => page.getByRole("region", { name: "Your weekly job" });
const button = (on: Page | Locator, name: string | RegExp) => on.getByRole("button", { name });

async function go(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator("#main h1").first()).toBeAttached(NAV);
  await page.waitForLoadState("networkidle").catch(() => {});
}
const home = async (page: Page) => {
  await go(page, "/");
  await expect(page.getByRole("navigation", { name: "Main menu" })).toBeVisible(NAV);
};

/** Presses a key, then waits for focus to settle. */
async function key(on: Locator, k: string) {
  await on.press(k);
  await on.page().evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

async function check(page: Page, name: string, show?: Locator) {
  // Next drops the page title for a moment while it refreshes, so scan again if that's when we looked.
  await expect(async () => {
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  }).toPass({ timeout: 30_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${name} scrolls sideways`).toBeLessThanOrEqual(0);
  if (!SHOTS) return;
  await show?.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}/job-${name}-${page.viewportSize()!.width}.png` });
}

for (const width of [1280, 390]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("Settings: pick from an example, change, cancel, and remove", async ({ page }) => {
      await go(page, "/settings");
      const main = page.locator("#weekly-job");
      await check(page, "settings-empty", main);

      await key(button(main, "Save my job"), "Enter");
      await expect(main.getByRole("alert").filter({ hasText: "Type a job first" })).toBeVisible();
      await expect(field(main)).toBeFocused();
      await page.keyboard.type("x".repeat(121));
      await key(field(main), "Enter");
      await expect(main.getByRole("alert").filter({ hasText: "That’s 121 characters" })).toBeVisible();
      await expect(field(main)).toHaveAttribute("aria-invalid", "true");
      await check(page, "settings-long", main);
      expect(await query("SELECT * FROM settings WHERE key = 'job'")).toEqual([]);

      await key(button(main, JOB), "Enter");
      await expect(field(main)).toHaveValue(JOB);
      await expect(main.getByRole("status").filter({ hasText: "It’s in the box" })).toBeVisible();
      await key(button(main, "Save my job"), "Enter");
      await expect(main.locator(".myjob-job")).toBeFocused(NAV);
      await expect(main).toContainText("Saved.");
      await check(page, "settings-saved", main);

      // Esc closes the form without saving, and doesn't leave the page.
      await key(button(main, "Change your job"), "Enter");
      await expect(field(main)).toBeFocused();
      await expect(field(main)).toHaveValue(JOB);
      await field(main).fill("Something else");
      await key(field(main), "Escape");
      await expect(button(main, "Change your job")).toBeFocused();
      await expect(page).toHaveURL(/\/settings$/);
      await expect(main.locator(".myjob-job")).toContainText(JOB);

      await key(button(main, "Change your job"), "Enter");
      await field(main).fill("  Planning   my week ");
      await key(field(main), "Enter");
      await expect(main.locator(".myjob-job")).toContainText("Planning my week");
      await expect(main.locator(".myjob-job")).toBeFocused();
      await page.reload();
      await expect(main.locator(".myjob-job")).toContainText("Planning my week", NAV);
      await page.waitForLoadState("networkidle").catch(() => {});

      await key(button(main, "Remove your job"), "Enter");
      await expect(field(main)).toBeFocused(NAV);
      await expect(field(main)).toHaveValue("");
      await expect(main.getByRole("status").filter({ hasText: "Removed." })).toBeVisible();
      // Somebody who removed their job isn't offered another one.
      await finish(U01);
      await home(page);
      await expect(strip(page)).toHaveCount(0);
    });

    test("a lesson shows the job, or lets them pick one right there", async ({ page }) => {
      test.skip(!withCard, "no lesson has a <YourJob> card yet");
      await go(page, `/m/${withCard!.replace(/\.mdx$/, "")}`);
      const card = page.getByRole("region", { name: "Your job", exact: true });
      await expect(card).toBeVisible(NAV);
      const todo = card.locator(".myjob-do");
      await expect(todo).not.toBeEmpty();
      await card.scrollIntoViewIfNeeded();
      await page.waitForTimeout(600); // the step fades in
      await check(page, "lesson-none", card);
      await field(card).focus();
      await page.keyboard.type(JOB);
      await key(field(card), "Enter");
      await expect(card.locator(".myjob-job")).toBeFocused(NAV);
      await expect(card.locator(".myjob-job")).toContainText(JOB);
      await expect(todo).not.toBeEmpty();
      await check(page, "lesson-saved", card);
      await key(card.getByRole("link", { name: "Change your job" }), "Enter");
      await expect(page).toHaveURL(/\/settings#weekly-job$/, NAV);
      await expect(page.locator("#weekly-job .myjob-job")).toContainText(JOB, NAV);
    });

    test("home asks once a week, and a yes counts as activity", async ({ page, context }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await pickedDaysAgo(2);
      await home(page);
      await expect(strip(page)).toHaveCount(0); // too soon

      await pickedDaysAgo(3);
      await home(page);
      await expect(strip(page)).toContainText(`Did you use AI for “${JOB}” this week?`);
      await expect(page.locator("#deck")).toContainText("so does using AI for your weekly job");
      await check(page, "home-ask");
      await key(button(strip(page), "Yes"), "Enter");
      await expect(strip(page).locator(".myjob-said")).toBeFocused(NAV);
      await expect(strip(page)).toContainText("Today counts toward your weekly rhythm");
      await expect(page.locator("#deck")).toContainText("1 of 4 active days");
      await check(page, "home-yes");

      const note = strip(page).getByRole("textbox", { name: "What did you have to fix?" });
      await key(button(strip(page), "Save note"), "Enter");
      await expect(note).toBeFocused();
      await expect(strip(page).getByRole("alert").filter({ hasText: "Write something first" })).toBeVisible();
      await note.fill("Two dates were wrong.");
      await key(button(strip(page), "Save note"), "Enter");
      await expect(strip(page)).toContainText("Saved in Your answers", NAV);
      await expect(strip(page).locator(".myjob-said")).toBeFocused();
      await check(page, "home-noted");
      expect(await checkins()).toMatchObject([{ job: JOB, used: 1, fixed: "Two dates were wrong." }]);

      await home(page);
      await expect(strip(page)).toHaveCount(0); // not again this week

      // A week later: "not this week" is fine, and adds no activity.
      await aWeekPasses();
      await query("DELETE FROM activity");
      await home(page);
      await key(button(strip(page), "Not this week"), "Enter");
      await expect(strip(page).locator(".myjob-said")).toBeFocused(NAV);
      await expect(strip(page)).toContainText("That’s fine");
      await expect(strip(page).getByRole("link")).toHaveAttribute("href", `/m/${REQUESTS}`);
      expect(await query("SELECT * FROM activity")).toEqual([]);
      await check(page, "home-no");
      await finish(REQUESTS);
      await aWeekPasses();
      await home(page);
      await key(button(strip(page), "Not this week"), "Enter");
      await expect(strip(page).getByRole("link")).toHaveAttribute("href", `/m/${FOLDER}`, NAV);

      // The log: copy it all, delete one, and keep one.
      await go(page, "/answers");
      const log = page.locator(".ans-log li");
      await expect(log).toHaveCount(3);
      await expect(log.last()).toContainText("What you fixed: Two dates were wrong.");
      await expect(page.locator("#main")).toContainText("Used AI 1 of 3 times");
      await check(page, "answers");
      await key(button(page, "Copy all as Markdown"), "Enter");
      await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain(`${JOB}: used AI\n\n> What did you have to fix?\n\nTwo dates were wrong.`);
      await key(button(log.last(), /^Delete your answer/), "Enter");
      await expect(button(log.last(), "Keep it")).toBeFocused();
      await check(page, "answers-delete");
      await key(button(log.last(), "Keep it"), "Enter");
      await expect(button(log.last(), /^Delete your answer/)).toBeFocused();
      await key(button(log.last(), /^Delete your answer/), "Enter");
      await key(button(log.last(), "Delete it"), "Enter");
      await expect(log).toHaveCount(2, NAV);
      await expect(log.last().locator(".ans-week")).toBeFocused();
      expect(await checkins()).toMatchObject([{ used: 0 }, { used: 0 }]);
    });

    test("they can change the job when home asks", async ({ page }) => {
      await pickedDaysAgo(30);
      await home(page);
      await key(button(strip(page), "Change job"), "Enter");
      await expect(field(strip(page))).toBeFocused();
      await key(field(strip(page)), "Escape");
      await expect(button(strip(page), "Change job")).toBeFocused();
      await key(button(strip(page), "Change job"), "Enter");
      await check(page, "home-change");
      await field(strip(page)).fill("Replies to customers");
      await key(field(strip(page)), "Enter");
      await expect(strip(page)).toContainText("Saved: Replies to customers.", NAV);
      await expect(strip(page).locator(".myjob-said")).toBeFocused();
      await home(page);
      await expect(strip(page)).toHaveCount(0); // a new job gets a few days first
    });

    test("home offers a job to earlier learners, not to new ones, until it's dismissed", async ({ page }) => {
      await finish(OTHER);
      await home(page);
      await expect(strip(page)).toHaveCount(0);

      await set("job-offer", "open"); // as the migration does for somebody who had started
      await home(page);
      await expect(strip(page)).toContainText("Pick one job you do every week");
      await check(page, "home-offer");
      await key(button(strip(page), "Pick a job"), "Enter");
      await expect(field(strip(page))).toBeFocused();
      await key(button(strip(page), "Cancel"), "Enter");
      await expect(button(strip(page), "Pick a job")).toBeFocused();
      await key(button(strip(page), "No thanks"), "Enter");
      await expect(strip(page).locator(".myjob-said")).toBeFocused(NAV);
      await expect(strip(page)).toContainText("you can pick one in Settings");
      await home(page);
      await expect(strip(page)).toHaveCount(0);

      // Finished U0.1 without picking: offered too, and picking works right there.
      await clear();
      await finish(U01);
      await home(page);
      await key(button(strip(page), "Pick a job"), "Enter");
      await field(strip(page)).fill(JOB);
      await key(field(strip(page)), "Enter");
      await expect(strip(page)).toContainText(`Saved: ${JOB}.`, NAV);
    });
  });
}

test("says so when an answer isn't saved, and lets them try again", async ({ page }) => {
  await pickedDaysAgo(10);
  await home(page);
  await page.route("**/*", (r) => (r.request().method() === "POST" && r.request().headers()["next-action"] ? r.abort() : r.fallback()));
  await key(button(strip(page), "Yes"), "Enter");
  await expect(strip(page).getByRole("alert")).toContainText("It wasn’t saved");
  expect(await checkins()).toEqual([]);
  await page.unroute("**/*");
  await key(button(strip(page), "Yes"), "Enter");
  await expect(strip(page)).toContainText("Today counts", NAV);
  expect(await checkins()).toHaveLength(1);
});
