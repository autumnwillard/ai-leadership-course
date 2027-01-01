import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// J4.3's toy, "Pull the frame back", and its slider figure, by keyboard, on a phone and a desktop: misleading, too wide, fair, and three decisions.
const SHOTS = process.env.SHOT_DIR;
const LESSON = "/m/j4-cost-and-impact/03-the-misleading-dashboard";
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await page.waitForTimeout(900); // the frame has stopped moving
  // Next drops the page title for a moment while it refreshes, so scan again if that's when we looked.
  await expect(async () => {
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  }).toPass({ timeout: 20_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`frame: three charts made fair, then a decision (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(LESSON);
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Pull the frame back", exact: true });
    const status = t.getByRole("status");
    const press = (name: string) => t.getByRole("button", { name, exact: true }).press("Enter");
    const choose = (name: string) => t.getByRole("radio", { name, exact: true }).press("Space");
    const shot = async (n: string) => {
      if (!SHOTS) return;
      await t.scrollIntoViewIfNeeded();
      await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" });
      await page.waitForTimeout(1000);
      await t.screenshot({ path: `${SHOTS}/${width}-frame-${n}.png` });
    };
    async function decide(fair: boolean, says: string) {
      await press("Decide with this chart");
      await expect(t.getByRole("heading", { name: fair ? "That's a fair chart" : "That would mislead you" })).toBeFocused();
      await expect(t).toContainText(says);
    }

    await expect(status).toContainText("92% use it every week");
    await shot("1-start");
    await decide(false, "70 of those people never opened it");
    await shot("2-misleads");
    await clean(page);
    await choose("Everybody at Pipkin");
    await expect(status).toContainText("23% use it every week");
    await decide(false, "nobody ever gave them a seat");
    await choose("People with a seat");
    await decide(true, "why the other 70 never opened it");
    await shot("3-seats");

    await press("Next chart");
    await expect(t.getByRole("heading", { name: /Can you hire fewer helpers/ })).toBeFocused();
    await expect(status).toContainText("Time per question fell 40%");
    await shot("4-time-start");
    await choose("Last August");
    await expect(status).toContainText("Last August isn't in the frame");
    const start = t.getByRole("slider", { name: /Since when/ });
    await start.press("Home");
    await expect(start).toHaveAttribute("aria-valuetext", "January two years ago");
    await choose("The first month shown");
    await decide(false, "gardeners sent letters");
    await shot("5-letters");
    await choose("Last August");
    for (let i = 0; i < 14; i++) await start.press("ArrowRight");
    await expect(status).toContainText("fell 5%");
    await decide(true, "you'd hire your four helpers");
    await shot("6-time-fair");
    await clean(page);

    await press("Next chart");
    await expect(status).toContainText("People who use it finish twice as much");
    await shot("7-work-start");
    await choose("The same people in March");
    await decide(false, "Eight people tried it and gave up");
    await choose("The whole team");
    await decide(false, "Half of these people never tried it");
    await choose("Everybody who tried it");
    await decide(true, "They all chose to try it");
    await shot("8-work-fair");
    await clean(page);

    await press("Decide about the seats");
    await expect(t.getByRole("button", { name: "Go to next August" })).toBeDisabled();
    await t.getByRole("radio", { name: /^Renew all 120 seats/ }).press("Space");
    await shot("9-decide");
    await clean(page);
    await press("Go to next August");
    await expect(t.getByRole("heading", { name: "72 seats sat empty for a year" })).toBeFocused();
    await shot("10-bad-end");
    await press("Decide again");
    await t.getByRole("radio", { name: /^Renew 50 seats, \$18,000/ }).press("Space");
    await press("Go to next August");
    await expect(t).toContainText("you still don't know");
    await press("Decide again");
    await t.getByRole("radio", { name: /lend 20 more/ }).press("Space");
    await press("Go to next August");
    await expect(t.getByRole("heading", { name: "You found out who else it helps" })).toBeFocused();
    await shot("11-good-end");
    await clean(page);
    await press("Start over");
    await expect(status).toContainText("92% use it every week");

    const f = page.getByRole("figure", { name: /share depends on what you count/ });
    await expect(f.getByRole("status")).toContainText("50%");
    await f.getByRole("slider").press("End");
    await expect(f.getByRole("status")).toContainText("20%");
    if (SHOTS) await f.screenshot({ path: `${SHOTS}/${width}-pasted.png`, style: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
  });
}
