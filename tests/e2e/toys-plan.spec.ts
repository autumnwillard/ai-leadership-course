import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Correct the plan" (U1.4): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`plan: only the right corrections get all 12 texts right (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u1-agent-craft/04-plan-first-then-execute");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Correct the plan", exact: true });
    const status = t.getByRole("status");
    const shot = async (n: string) => { if (SHOTS) { await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}.tenmin-clock{position:static!important}" }); await page.waitForTimeout(700); await t.screenshot({ path: `${SHOTS}/plan-${width}-${n}.png` }); } };
    /** Open a line, then move down from the agent's version. */
    const change = async (line: number, downs: number) => {
      await t.locator(".plan-sheet li > button").nth(line - 1).press("Enter");
      await t.getByRole("group", { name: `Line ${line} should say` }).getByRole("radio").first().focus();
      for (let i = 0; i < downs; i++) await page.keyboard.press("ArrowDown");
    };
    const go = () => t.getByRole("button", { name: "Go ahead" }).press("Enter");

    // Approving it as it is: every family is affected.
    await shot("start");
    await go();
    await expect(status).toContainText("for 12 of the 12 families");
    await expect(t.getByRole("heading", { name: "The 12 texts it wrote" })).toBeFocused();
    await expect(t.getByText("Line 2: a problem for 4 families.")).toBeVisible();
    await shot("lost");

    // Two good corrections, and one to a line that was fine.
    await t.getByRole("button", { name: "Go back to the plan" }).press("Enter");
    await expect(t.getByRole("heading", { name: "The agent's plan" })).toBeFocused();
    await change(2, 1);
    await change(6, 1);
    await change(5, 2);
    await shot("editing");
    await go();
    await expect(status).toContainText("for 8 of the 12 families");
    await expect(t.getByText("The agent's version was fine.")).toBeVisible();
    await expect(t.getByText("Line 6: your change saved 12 texts.")).toBeVisible();
    await shot("mixed");

    // Put line 5 back, and correct line 4.
    await t.locator(".plan-sheet li > button").nth(4).press("Enter");
    await t.getByRole("group", { name: "Line 5 should say" }).getByRole("radio").nth(2).focus();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await change(4, 2);
    await go();
    await expect(status).toContainText("All 12 are right. It took 3 rounds");
    await shot("won");
    await clean(page);
  });
}
