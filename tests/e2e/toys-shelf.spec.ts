import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// U2.9: sort rules into files. Lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
const LESSON = "/m/u2-your-work-with-agents/09-share-claude-md";
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`shelf: each rule has one file that suits everyone (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(LESSON);
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Put each rule where the right agents read it", exact: true });
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/shelf-${width}-${n}.png` }); } };
    const rule = (text: string) => t.locator(".shelf-rule").filter({ hasText: text });
    const move = async (text: string, to: string) => {
      await rule(text).press("Enter");
      await t.locator(`[data-place="${to}"] .shelf-put`).press("Enter");
      await expect(rule(text)).toBeFocused();
    };
    const run = t.getByRole("button", { name: "Have the agents do their jobs" });
    const result = t.getByRole("status");

    // As the story starts: fine for you, wrong for everyone else.
    await run.press("Enter");
    await expect(result).toContainText("6 things went wrong, in 3 of the 4 jobs.");
    await expect(run).toBeFocused();
    await clean(page);
    await shot("start-lost");

    // Everything shared: Noor gets your Spanish.
    for (const r of ["Hello, cooks", "exact amounts", "full name", "Spanish", "kitchen notes"]) await move(r, "team");
    await expect(result).toBeEmpty();
    await run.press("Enter");
    await expect(t.locator(".shelf-jobs")).toContainText("Noor doesn't speak Spanish.");
    await shot("all-shared");

    await move("full name", "company");
    await move("Spanish", "mine");
    await rule("kitchen notes").press("Space");
    await shot("held");
    await t.locator('[data-place="here"] .shelf-put').press("Space");
    await expect(rule("kitchen notes")).toBeFocused();
    await run.press("Enter");
    await expect(result).toContainText("All four jobs came out right.");
    await shot("won");
    await clean(page);
  });
}
