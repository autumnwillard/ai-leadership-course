import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Plan the school fair" (U3.3): lose twice, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`lanes: share out the jobs and read the results (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u3-scaling-yourself/02-two-agents-at-once");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Plan the school fair", exact: true });
    const status = t.getByRole("status");
    const button = (name: string | RegExp) => t.getByRole("button", { name, exact: typeof name === "string" });
    const give = async (jobs: string[], agent: number) => { for (const j of jobs) await button(`Agent ${agent} for ${j}`).press("Enter"); };
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(400); await t.screenshot({ style: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden!important}", path: `${SHOTS}/lanes-${width}-${n}.png` }); } };
    const run = async () => {
      await button(/^Run/).press("Enter");
      await page.keyboard.press("Enter"); // skip to the end
    };

    await button("Run both agents").press("Enter");
    await expect(status).toContainText("6 jobs still need an agent");

    // The map before the booth list, and both web page jobs at once.
    await give(["Map", "Booth list", "Raffle"], 1);
    await give(["Poster", "Volunteer letter", "Parking"], 2);
    await run();
    await expect(status).toContainText("2 things went wrong");
    await clean(page);
    await shot("broken");

    // Fix both, but now the poster and the letter overlap. Nothing says so.
    await button(/^Booth list .*Move earlier/).press("Enter");
    await expect(button(/^Booth list 4:00 to 4:20/)).toBeFocused();
    await give(["Poster", "Map"], 1);
    await button("Agent 1 for Raffle").press("Enter"); // take it back, then give it again so that it's last
    await button("Agent 1 for Raffle").press("Enter");
    // Agent 1: booths, poster, raffle. Agent 2: letter, parking, map.
    await give(["Map"], 2);
    await button(/^Volunteer letter .*Move earlier/).press("Enter");
    await button(/^Volunteer letter .*Move earlier/).press("Enter");
    await expect(button(/^Volunteer letter 4:10 to 4:30/)).toBeVisible();
    await expect(button(/^Map 4:30 to 4:50/)).toBeVisible();
    await run();
    await expect(status).toContainText("nothing is missing");
    await shot("quiet");
    await page.keyboard.press("Enter");
    await expect(t.getByRole("heading", { name: "Do they agree?" })).toBeFocused();
    await button("They agree, so send both").press("Enter");
    await expect(status).toContainText("two different closing times");
    await shot("sent");

    // Run it again and find the two lines this time.
    await button("Change the plan").press("Enter");
    await run();
    await page.keyboard.press("Enter");
    await button("Free to get in").press("Enter");
    await button(/^When the fair ends at 3 pm/).press("Enter");
    await expect(status).toContainText("can be true at the same time");
    await button(/^Come any time from 11 am to 4 pm/).press("Space");
    await expect(status).toContainText("You found it.");
    await status.evaluate((el) => el.scrollIntoView({ block: "center" })); // axe counts a line half under the step bar as too small
    await clean(page);
    await shot("found");

    // One after the other: they agree.
    await button("Change the plan").press("Enter");
    await give(["Poster"], 2);
    await give(["Map"], 1);
    await button(/^Map .*Move earlier/).press("Enter");
    // Agent 1: booths, map, raffle. Agent 2: parking, letter, poster.
    await run();
    await page.keyboard.press("Enter");
    await expect(button("Come any time from 11 am to 3 pm")).toBeVisible();
    await button("They agree, so send both").press("Enter");
    await expect(status).toContainText("Everything is right");
    await shot("won");
    await clean(page);
  });
}
