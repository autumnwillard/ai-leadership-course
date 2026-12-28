import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Get the same result every time" (U2.10): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`clash: each pair needs its own fix (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u2-your-work-with-agents/10-conflicting-rules");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const t = page.getByRole("region", { name: "Get the same result every time", exact: true });
    const go = t.getByRole("button", { name: "Run each job 5 times" });
    const status = t.getByRole("status");
    const rule = (name: RegExp) => t.getByRole("button", { name });
    const fix = (name: RegExp) => t.getByRole("radio", { name });
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(600); await t.screenshot({ path: `${SHOTS}/clash-${width}-${n}.png` }); } };

    await go.press("Enter");
    await expect(status).toContainText("None of the three jobs is right every time.");
    await expect(t.getByText("It isn't the same every time.")).toHaveCount(3);
    await expect(go).toBeFocused();
    await shot("1-mixed");

    // A pair that only sounds opposed can't be "fixed".
    await rule(/^Use medical terms/).press("Enter");
    await rule(/^Greet owners by name/).press("Space");
    await expect(status).toContainText("These two don't clash.");
    await expect(t.getByRole("radio")).toHaveCount(0);

    // Deleting what clashes makes the results the same, and wrong.
    await rule(/^Keep messages to owners/).press("Enter"); // a third pick starts again
    await rule(/^After surgery/).press("Enter");
    await expect(status).toContainText("These two clash.");
    await fix(/^Delete the 40-word rule/).press("Space");
    await shot("2-fixing");
    await rule(/^Tell owners to call/).press("Enter");
    await rule(/^Send owners to the booking page/).press("Enter");
    await fix(/^Delete the phone rule/).press("Space");
    await rule(/^Put the day's list/).press("Enter");
    await rule(/^Sort lists by/).press("Enter");
    await fix(/^Delete the front desk's rule/).press("Space");
    await go.press("Enter");
    await expect(status).toContainText("One of the three jobs is right every time.");
    await expect(t.getByText("It's the same every time, but it's wrong.")).toHaveCount(2);
    await shot("3-wrong");

    // Pick the same pairs again to change your mind.
    await rule(/^Keep messages to owners/).press("Enter");
    await rule(/^After surgery/).press("Enter");
    await expect(fix(/^Delete the 40-word rule/)).toBeChecked();
    await fix(/^Add “except after surgery”/).press("Space");
    await rule(/^Put the day's list/).press("Enter");
    await rule(/^Sort lists by/).press("Enter");
    await fix(/^Change your rule/).press("Space");
    await go.press("Enter");
    await expect(status).toContainText("All three jobs are right");
    await shot("4-won");
    await clean(page);
  });
}
