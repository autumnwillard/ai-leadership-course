import { createClient } from "@libsql/client";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { WRITTEN } from "./course";

// Moving through and between lessons (DESIGN.md §5.6): the whole lesson is on the page, scrolling
// moves the current step and saves it, nothing has to be answered, "Mark complete" is always there
// and can be undone, and Next goes straight to the next lesson on the core path.

const SHOTS = process.env.SHOT_DIR;
const NAV = { timeout: 60_000 };
const KEY = "u2-your-work-with-agents/03-writing";
const LESSON = `/m/${KEY}`;

async function sql(q: string, args: (string | number)[] = []) {
  const db = createClient({ url: "file:data/test.db", timeout: 5000 });
  try {
    return (await db.execute({ sql: q, args })).rows;
  } finally {
    db.close();
  }
}
const clear = () => sql("DELETE FROM lesson_progress WHERE lesson_key = ?", [KEY]).catch(() => []);
const progress = async () => (await sql("SELECT status, step FROM lesson_progress WHERE lesson_key = ?", [KEY]))[0];

test.beforeEach(async () => {
  test.slow(); // first compiles under `next dev`
  await clear();
});
test.afterAll(clear);

const status = (page: Page) => page.getByText(/^Step \d+ of \d+$/);
const rail = (page: Page) => page.getByRole("navigation", { name: "In this lesson" });

async function open(page: Page) {
  await page.goto(LESSON);
  await expect(page.getByRole("button", { name: "Mark complete" })).toBeVisible(NAV);
  await page.waitForLoadState("networkidle");
}

async function expectNoAxeViolations(page: Page) {
  // Next drops the title for a moment while it refreshes after a save.
  await page.waitForTimeout(500);
  await expect(page).toHaveTitle(/\S/);
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

test("the whole lesson is there to scroll, with nothing answered, and the place is kept", async ({ page }) => {
  await open(page);
  const total = Number((await status(page).textContent())!.match(/of (\d+)/)![1]);
  await expect(page.getByRole("region", { name: /^Step \d+ of \d+$/ })).toHaveCount(total);
  await expect(page.getByRole("button", { name: /Continue/ })).toHaveCount(0);
  await expect(status(page)).toHaveText(`Step 1 of ${total}`);

  // Scroll to step 3 with the wheel: the bar and the rail follow, and it's saved.
  const third = page.getByRole("region", { name: `Step 3 of ${total}` });
  await page.mouse.move(700, 400);
  for (let i = 0; i < 80 && (await third.boundingBox())!.y > 250; i++) {
    await page.mouse.wheel(0, 200);
    await page.waitForTimeout(40);
  }
  await expect(status(page)).toHaveText(`Step 3 of ${total}`);
  await expect(rail(page).locator('[aria-current="step"]')).toHaveCount(1);
  await expect(rail(page).getByRole("listitem").nth(2)).toHaveAttribute("aria-current", "step");
  await expect.poll(async () => (await progress())?.step).toBe(2);
  expect((await progress()).status).toBe("started");

  // Coming back offers the place, by keyboard too.
  await page.goto("/glossary");
  await open(page);
  await expect(page.getByText(/You left off at step 3/)).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/lesson-resume.png` });
  await page.getByRole("link", { name: "Jump back in" }).focus();
  await page.keyboard.press("Enter");
  await expect(status(page)).toHaveText(`Step 3 of ${total}`);
  await expect(third).toBeInViewport();

  // The bottom of the page is the last step.
  await page.keyboard.press("End");
  await expect(status(page)).toHaveText(`Step ${total} of ${total}`);
});

test("the rail jumps to any step", async ({ page }) => {
  await open(page);
  const links = rail(page).getByRole("link");
  await links.nth(3).focus();
  await page.keyboard.press("Enter");
  await expect(status(page)).toHaveText(/^Step 4 of/);
  await expect(page.getByRole("region", { name: /^Step 4 of/ })).toBeInViewport();
});

test("Mark complete works from the top, can be undone, and Next goes on", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Mark complete" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Lesson complete")).toBeVisible();
  const undo = page.getByRole("button", { name: "Completed Undo" });
  await expect(undo).toBeFocused();
  await expect.poll(async () => (await progress())?.status).toBe("completed");

  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Mark complete" })).toBeFocused();
  await expect(page.getByText("Lesson complete")).toHaveCount(0);
  await expect.poll(async () => (await progress())?.status).toBe("started");

  await page.getByRole("link", { name: "Next lesson" }).click();
  await expect(page).toHaveURL(/\/04-mcp-in-practice$/, NAV);
  const between = page.getByRole("navigation", { name: "Previous and next" });
  await between.getByRole("link", { name: /^Previous U2\.2/ }).click();
  await expect(page).toHaveURL(/\/02-data-analysis$/, NAV);
});

test("Next skips lessons that aren't written, and a module's last core lesson offers its quiz", async ({ page }) => {
  const last = "j1-concepts-that-drive-decisions/03-decode-the-meeting";
  const next = WRITTEN[WRITTEN.findIndex((l) => l.key === last) + 1];
  await page.goto(`/m/${last}`);
  await page.getByRole("link", { name: "Next lesson" }).click();
  await expect(page).toHaveURL(new RegExp(`/m/${next.key}$`), NAV);
  await expect(page.getByRole("heading", { level: 1, name: next.code })).toBeVisible(NAV);
  await expect(page.getByText("Coming later")).toHaveCount(0);

  await page.goto("/m/u2-your-work-with-agents/05-package-it");
  await expect(page.getByRole("link", { name: /^Module quiz/ })).toHaveAttribute("href", "/m/u2-your-work-with-agents/quiz");
  await page.goto("/m/u1-agent-craft/06-review-output-fast");
  await page.getByRole("link", { name: /^Module quiz/ }).click();
  await expect(page).toHaveURL(/\/m\/u1-agent-craft\/quiz$/, NAV);
});

for (const width of [1280, 390]) {
  test(`fits and passes axe at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await open(page);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/lesson-top-${width}.png` });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
    await page.getByRole("button", { name: "Mark complete" }).click();
    await page.keyboard.press("End");
    await expect(page.getByText("Lesson complete")).toBeInViewport();
    await page.waitForTimeout(600); // the last step's fade-in
    await expectNoAxeViolations(page);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/lesson-end-${width}.png` });
  });
}

test("goals show at the top and again at the end, where each links back to its practice step", async ({ page }) => {
  await open(page);
  const top = page.getByRole("region", { name: "After this lesson you can" });
  const end = page.getByRole("region", { name: "Can you do these now?" });
  const goals = await top.getByRole("listitem").count();
  expect(goals).toBeGreaterThan(0);
  await expect(end.getByRole("listitem")).toHaveCount(goals);

  const back = end.getByRole("link").first();
  const target = (await back.getAttribute("href"))!;
  await back.press("Enter");
  await expect(page.locator(target)).toBeInViewport();
  await expectNoAxeViolations(page);
  if (SHOTS) {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await top.scrollIntoViewIfNeeded();
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(300); // The step tracker follows on the next frame.
      await page.screenshot({ path: `${SHOTS}/goals-top-${width}.png` });
      await end.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${SHOTS}/goals-end-${width}.png` });
    }
  }
});

test("sources are listed at the end, each with a link and what it backs up", async ({ page }) => {
  await open(page);
  const list = page.getByRole("region", { name: "Where this comes from" });
  const items = list.getByRole("listitem");
  expect(await items.count()).toBeGreaterThan(0);
  await expect(items.first().getByRole("link")).toHaveAttribute("href", /^https:/);
  await expect(items.first().getByRole("paragraph").first()).not.toBeEmpty();
  await expectNoAxeViolations(page);
  if (SHOTS)
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await list.screenshot({ path: `${SHOTS}/sources-${width}.png` });
    }

  // A lesson that uses no outside sources says so.
  await page.goto("/m/p2-ai-in-your-product-process/01-pick-the-process");
  await expect(list).toContainText("doesn't rely on outside sources");
});
