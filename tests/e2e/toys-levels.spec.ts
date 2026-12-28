import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Let customers use it for a week" (P5.1): lose twice and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`levels: each action needs its own level (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/p5-shipping-ai-features/01-how-much-autonomy");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Let customers use it for a week", exact: true });
    const status = t.getByRole("status");
    const run = t.getByRole("button", { name: /^Run/ });
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(500); await page.screenshot({ path: `${SHOTS}/levels-${width}-${n}-view.png` }); await t.screenshot({ path: `${SHOTS}/levels-${width}-${n}.png` }); } };
    /** Moves an action's level down with the arrow key, as a keyboard user would. */
    const lower = async (action: string, times: number) => {
      const g = t.getByRole("radiogroup", { name: action });
      for (let i = 0; i < times; i++) await g.getByRole("radio", { checked: true }).press("ArrowLeft");
      await expect(g.getByRole("radio").nth(3 - times)).toBeChecked();
    };

    // Gwen's idea: act on everything.
    await run.press("Enter");
    await expect(status).toContainText("Too late to take back: reminders, calendar copies, messages, cancellations and exports.");
    await expect(run).toBeFocused();
    await shot("gwen");

    // Asking for approval of everything: people stop reading.
    await lower("Answer a how-to question", 2);
    await lower("Change when reminders go out", 1);
    await lower("Copy appointments", 2);
    await lower("Send a message", 2);
    await lower("Cancel appointments", 3);
    await lower("Export the client list", 3);
    await run.press("Space");
    await expect(status).toContainText("Extra work for customers: answers.");
    await expect(t.getByText("without reading")).toHaveCount(2);
    await shot("tired");

    await t.getByRole("radiogroup", { name: "Answer a how-to question" }).getByRole("radio", { checked: true }).press("ArrowRight");
    await expect(t.getByText("Last week: extra work")).toBeVisible();
    await run.press("Enter");
    await expect(status).toContainText("Every mistake was harmless, caught or undone");
    await expect(t.getByText("That's a good week.")).toBeVisible();
    await shot("won");
    await clean(page);
  });
}
