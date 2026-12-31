import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Pick the number, then let a quarter go by" (J4.2): two poor choices, then a good one, with the keyboard, on a phone and a desktop.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`gauge: count pull requests, hide a good pair, then explain it (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/j4-cost-and-impact/02-metrics-that-resist-gaming");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const t = page.getByRole("region", { name: "Pick the number, then let a quarter go by", exact: true });
    const status = t.getByRole("status");
    const pick = async (name: RegExp) => {
      await t.getByRole("radio", { name }).focus();
      await page.keyboard.press("Space");
    };
    const press = async (name: string) => {
      await t.getByRole("button", { name }).focus();
      await page.keyboard.press("Enter");
    };
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(1500); await t.screenshot({ path: `${SHOTS}/gauge-${width}-${n}.png` }); } };
    const clinics = t.getByRole("region", { name: "What clinics got" });

    await expect(t.getByRole("button", { name: "Let the quarter go by" })).toBeDisabled();
    await t.scrollIntoViewIfNeeded();
    await shot("start");
    await pick(/^Pull requests per person/);
    await pick(/^Nothing/);
    await pick(/^Show each person/);
    await press("Let the quarter go by");
    await expect(t.getByRole("heading", { name: "The end of March" })).toBeFocused();
    await expect(status).toContainText("clinics wait longer");
    await expect(clinics).not.toContainText("Better");
    await expect(t).toContainText("Shows up in the table with a zero.");
    await shot("pull-requests");
    await page.waitForTimeout(1200);
    await clean(page);

    // The choices are still there, so only two need to change.
    await press("Change what you measure");
    await expect(t.getByRole("heading", { name: "Before January" })).toBeFocused();
    await expect(t.getByRole("radio", { name: /^Pull requests/ })).toBeChecked();
    await pick(/^Days from a clinic/);
    await pick(/^Fixes that clinics report again/);
    await pick(/^Keep one figure for the team to yourself/);
    await press("Let the quarter go by");
    await expect(status).toContainText("nobody knew what they were for");

    await press("Change what you measure");
    await pick(/^Keep one figure for the team, and explain/);
    await press("Let the quarter go by");
    await expect(status).toContainText("You could decide from this one.");
    await expect(status).toContainText("It still misses the hardest work.");
    await expect(status).toContainText("1 of the 4 pairs");
    await shot("good");
    await page.waitForTimeout(1200);
    await clean(page);
    await press("Try another pair");
    await expect(t.getByRole("button", { name: "Let the quarter go by" })).toBeEnabled();
  });
}
