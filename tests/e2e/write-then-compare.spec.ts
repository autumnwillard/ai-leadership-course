import { createClient } from "@libsql/client";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// The "write, then compare" exercises: the answer stays hidden until you write or choose to skip,
// focus follows what you did, and the block works by keyboard and on a phone. Saving has its own
// spec (written-answers.spec.ts); this one starts and ends with nothing written.
const SHOTS = process.env.SHOT_DIR;
const NAV = { timeout: 60_000 };
test.describe.configure({ timeout: 180_000 });

async function clear() {
  const db = createClient({ url: "file:data/test.db", timeout: 5000 });
  await db.execute("DELETE FROM written_answers").catch(() => {}); // no table before the first request
  db.close();
}
test.beforeAll(clear);
test.afterAll(clear);

const EXERCISES = [
  { path: "/m/j1-concepts-that-drive-decisions/01-tiers-effort-and-the-costqualityspeed-dial", hidden: "I'd move this job to setting B", points: 3 },
  { path: "/m/p2-ai-in-your-product-process/04-run-it-as-a-team", hidden: "They practice once a month", points: 5 },
  { path: "/m/p3-prototyping-to-learn/04-is-it-good-enough", hidden: "Carl could go home while a patient", points: 4 },
  { path: "/m/u3-scaling-yourself/01-the-trust-ladder", hidden: "So you could tell Jordan", points: 3 },
  { path: "/m/l1-leading-adoption/01-where-ai-should-change-the-work", hidden: "ask all four hotels at once", points: 5 },
  { path: "/m/l1-leading-adoption/03-share-a-good-setup", hidden: "Yes to showing who has agreed", points: 4 },
  { path: "/m/l1-leading-adoption/04-agents-that-run-agents", hidden: "Use at most six agents", points: 5 },
  { path: "/m/l1-leading-adoption/05-design-an-ai-factory", hidden: "Nina builds one report by hand", points: 5 },
  { path: "/m/l1-leading-adoption/06-plan-the-stages", hidden: "is the animal still there", points: 5 },
  { path: "/m/l1-leading-adoption/07-a-team-of-people-and-agents", hidden: "We can teach them how to work with agents", points: 5 },
  { path: "/m/j3-should-this-be-ai-judging-proposals/05-build-compose-or-buy", hidden: "I'd like to keep renting the bidding software", points: 5 },
  { path: "/m/e1-piloting-coding-agents/02-designing-a-fair-bake-off", hidden: "Three engineers start with the agent", points: 5 },
  { path: "/m/e2-team-workflows-that-work/03-task-fit-at-team-scale", hidden: "watches the line", points: 5 },
  { path: "/m/e2-team-workflows-that-work/04-practices-that-transfer", hidden: "one step, and using the list is four", points: 4 },
];

async function expectNoAxeViolations(page: Page) {
  await page.waitForTimeout(500);
  const results = await new AxeBuilder({ page })
    .include(".wtc")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

for (const [i, { path, hidden, points }] of EXERCISES.entries()) {
  test(`${path.split("/").slice(2).join("/")}: write, compare and tick, by keyboard`, async ({ page }) => {
    await page.goto(path);
    const block = page.locator(".wtc");
    const box = block.getByRole("textbox", { name: "Your answer" });
    await expect(box).toBeVisible(NAV);
    await expect(page.getByText(hidden)).toHaveCount(0);
    await expectNoAxeViolations(page);

    // Nothing written: it says so, and puts you back in the box.
    await block.getByRole("button", { name: "Compare" }).focus();
    await page.keyboard.press("Enter");
    await expect(block.getByRole("status")).toContainText("Write something first");
    await expect(box).toBeFocused();
    await expect(page.getByText(hidden)).toHaveCount(0);

    await page.keyboard.type("I'd check every one for now.");
    await expect(block.getByRole("status")).toBeEmpty();
    await expect(block.getByText("Saved on this computer")).toBeVisible();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(block.getByRole("heading", { name: "One good answer" })).toBeFocused();
    await expect(page.getByText(hidden)).toBeVisible();
    await expect(box).toHaveValue("I'd check every one for now.");

    const ticks = block.getByRole("group", { name: "Tick what your answer does" }).getByRole("checkbox");
    await expect(ticks).toHaveCount(points);
    await ticks.first().focus();
    await page.keyboard.press("Space");
    await expect(block.getByText(`1 of ${points} ticked.`)).toBeVisible();
    await expectNoAxeViolations(page);
    if (SHOTS) await block.screenshot({ path: `${SHOTS}/wtc-${i}-1280.png` });

    await block.getByRole("button", { name: "Hide it and try again" }).click();
    await expect(box).toBeFocused();
    await expect(box).toHaveValue("I'd check every one for now.");
    await expect(page.getByText(hidden)).toHaveCount(0);
  });

  test(`${path.split("/").slice(2).join("/")}: skip the writing on a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    const block = page.locator(".wtc");
    await expect(block).toBeVisible(NAV);
    if (SHOTS) await block.screenshot({ path: `${SHOTS}/wtc-${i}-390-before.png` });
    await block.getByRole("button", { name: "Show me without writing" }).click();
    await expect(block.getByRole("heading", { name: "One good answer" })).toBeFocused();
    await expect(page.getByText(hidden)).toBeVisible();
    await expect(block.getByRole("checkbox")).toHaveCount(0);
    await expect(block.getByRole("listitem")).toHaveCount(points);
    await expectNoAxeViolations(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    if (SHOTS) await block.screenshot({ path: `${SHOTS}/wtc-${i}-390.png` });
  });
}
