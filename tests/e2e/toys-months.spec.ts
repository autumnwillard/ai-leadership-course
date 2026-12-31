import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Can your plan last until January?" (U0.2): lose, rewrite and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`months: lose, rewrite, win (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u0-start-here/01-what-changed-in-the-last-6-months");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Can your plan last until January?", exact: true });
    const status = t.getByRole("status");
    const head = t.locator(".months-side h4");
    const pick = async (text: RegExp) => t.locator(".months-opts").getByRole("button", { name: text }).press("Enter");
    const press = async (name: string) => {
      await expect(t.getByRole("button", { name })).toBeFocused();
      await page.keyboard.press("Enter");
    };
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/months-${width}-${n}.png` }); } };

    // A plan of tempting guesses. Each choice moves on to the next line.
    await pick(/highest published test scores/);
    await expect(head).toBeFocused();
    await expect(head).toContainText("Budget");
    await shot("writing");
    await pick(/one-year deal/);
    await pick(/one lab/);
    await pick(/the way they do now/);
    await pick(/settled before anyone builds/);
    await press("Let the months go by");
    await expect(status).toHaveText("June 12: your Access line breaks.");
    await shot("june");
    await press("Keep going");
    await expect(status).toHaveText("July 27: your Rules line breaks.");
    await press("Keep going");
    await expect(status).toHaveText("September 22: your Model and Budget lines break.");
    await shot("september");
    await press("Keep going");
    await press("Keep going");
    await expect(status).toContainText("All five lines broke.");
    await shot("lost");
    await clean(page);

    // Everything survives, but running your own model takes too long.
    await press("Rewrite the plan");
    await expect(head).toBeFocused();
    await expect(t.locator(".months-opts")).toContainText("Broke on September 22.");
    await shot("rewrite");
    await pick(/10 real emails/);
    await pick(/check it monthly/);
    await pick(/our own computers/);
    await pick(/Automatic tests/);
    await pick(/another in December/);
    await press("Let the months go by");
    await expect(status).toContainText("All five lines held, but you aren't ready.");
    await shot("late");

    await press("Rewrite the plan");
    await expect(head).toContainText("Access");
    await pick(/two labs/);
    await press("Let the months go by");
    await expect(status).toContainText("Your plan made it to January.");
    await expect(t.locator(".months-plan del")).toHaveCount(5);
    await expect(t.locator(".months-feed > li")).toHaveCount(8);
    await shot("won");
    await t.locator(".months-feed summary").first().press("Enter"); // past events open again, with their sources
    await expect(t.getByRole("link", { name: /35.7% more code changes/ })).toBeVisible();
    await clean(page);
  });
}
