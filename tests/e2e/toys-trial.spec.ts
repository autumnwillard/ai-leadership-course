import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// E1.1's two toys, by keyboard, on a phone and a desktop: "Test the two agents" (Robin's test, the gates, two good tests) and "Take the result apart".
const SHOTS = process.env.SHOT_DIR;
const LESSON = "/m/e1-piloting-coding-agents/02-designing-a-fair-bake-off";
test.describe.configure({ timeout: 180_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  await page.waitForTimeout(1200); // the ten tries have landed
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

async function open(page: Page, width: number, name: string) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(LESSON);
  await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
  const t = page.getByRole("region", { name, exact: true });
  const shot = async (n: string) => {
    if (!SHOTS) return;
    await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" });
    await t.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    await t.screenshot({ path: `${SHOTS}/${width}-${n}.png` });
  };
  return { t, shot };
}

for (const width of [1280, 390]) {
  test(`trial: a confident wrong answer, shut gates and two good tests (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Test the two agents");
    const status = t.getByRole("status");
    const pick = (name: string | RegExp) => t.getByRole("radio", { name }).press("Space");
    const one = async (last: boolean) => {
      await t.getByRole("button", { name: "Run the test" }).press("Enter");
      await expect(status).toContainText("You agreed on the rule", { timeout: 15_000 });
      await t.getByRole("button", { name: "Turn over the card" }).press("Enter");
      await expect(status).toContainText("run 10 times");
      if (!last) await t.getByRole("button", { name: /^Now try/ }).press("Enter");
    };
    const pair = async () => {
      await one(false);
      await one(true);
    };
    await shot("trial-1-start");

    // Robin's test: a clear winner, and it's the wrong one.
    await t.getByRole("button", { name: "Run the test" }).press("Enter");
    await expect(status).toContainText("Choose Magpie. Magpie is ahead by", { timeout: 15_000 });
    await shot("trial-2-winner");
    await t.getByRole("button", { name: "Turn over the card" }).press("Enter");
    await expect(t.getByRole("heading", { name: "Heron is better for your team" })).toBeVisible();
    await expect(status).toContainText("was never right");
    await expect(status).toContainText("You only tried small fixes");
    await t.getByRole("button", { name: "Now try Otter or Finch" }).press("Enter");
    await one(true);
    await expect(t.getByRole("heading", { name: "Otter and Finch are equally good" })).toBeVisible();
    await expect(t.getByRole("heading", { name: "You can't rely on this test yet" })).toBeVisible();
    await shot("trial-3-bad");
    await t.getByRole("button", { name: "Change the test" }).press("Enter");
    await expect(t.getByRole("radio", { name: /^Small fixes/ })).toBeFocused();
    await clean(page);

    // Fair in every way, but half the team gets each agent: luck decides.
    await pick(/^Whatever comes in, except/);
    await pick(/^Half the team/);
    await pick(/^A day of setup/);
    await pick(/^Jobs that still work/);
    await pair();
    await expect(status).toContainText("people differ a lot");
    await shot("trial-4-luck");

    await pick(/then they swap/);
    await pair();
    await expect(t.getByRole("heading", { name: "A test you can believe, for 6 jobs" })).toBeVisible();
    await expect(t.getByRole("radio", { name: /Heron or Magpie/ })).toHaveAccessibleName(/Right in 9 of 10/);
    await shot("trial-5-good");
    await clean(page);

    await pick(/^Whatever comes in, the gate code too/);
    await pair();
    await expect(t.getByRole("heading", { name: "Your test shut the gates" })).toBeVisible();
    await pick(/^Whatever comes in, except/);
    await pick(/^Both agents do every job/);
    await pair();
    await expect(t.getByRole("heading", { name: "The surest answer, for half of your team's work" })).toBeVisible();
    await shot("trial-6-sure");
  });

  test(`apart: the lead goes when you compare like with like (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Take the result apart");
    const status = t.getByRole("status");
    await expect(t.getByText("80% held: 16 of 20 jobs")).toBeVisible();
    await shot("apart-1-start");
    await t.getByRole("button", { name: "Pay for Kite" }).press("Enter");
    await expect(status).toContainText("The lead came from Joss");
    await t.getByRole("checkbox", { name: /under an hour/ }).press("Space");
    await expect(t.getByText("56% held: 5 of 9 jobs")).toBeVisible();
    await expect(t.getByText("56% held: 10 of 18 jobs")).toBeVisible();
    await t.getByRole("button", { name: /doesn't show/ }).press("Enter");
    await expect(status).toContainText("56% held for both");
    await shot("apart-2-even");
    await clean(page);
  });
}
