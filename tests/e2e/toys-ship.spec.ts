import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Get five changes to Friday" (P1.2): lose, change the plan and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`ship: only a sorted, split week works (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/p1-how-ai-is-changing-product/02-who-builds-now");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Get five changes to Friday", exact: true });
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const status = t.getByRole("status");
    const run = t.getByRole("button", { name: "Let the week run" });
    const lane = async (change: string, n: number) => {
      const group = t.getByRole("radiogroup", { name: new RegExp(`^Lane for: ${change}`) });
      await group.getByRole("radio", { name: "Lane 1" }).focus();
      await page.keyboard.press("Space");
      for (let i = 1; i < n; i++) await page.keyboard.press("ArrowRight");
      await expect(group.getByRole("radio", { name: `Lane ${n}` })).toBeChecked();
    };
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(600); await t.screenshot({ path: `${SHOTS}/ship-${width}-${n}.png` }); } };

    // Too loose: harm that stays.
    await expect(run).toBeDisabled();
    for (const [c, n] of [["Fix", 1], ["Add", 1], ["Let", 2], ["Move", 2], ["Correct", 2]] as const) await lane(c, n);
    await run.press("Enter");
    await expect(t.getByRole("heading", { name: "Friday: what happened" })).toBeFocused();
    await expect(status).toContainText("Two pull requests did harm that nobody can undo");
    await expect(status).toContainText("nobody could switch it off");
    await shot("loose");

    // Too strict: Lena runs over and quick fixes wait.
    for (const c of ["Fix", "Add", "Let", "Move", "Correct"]) await lane(c, 3);
    await expect(status).toContainText("You've changed the plan.");
    await run.press("Enter");
    await expect(status).toContainText("Lena needed 10 hours and had 8");
    await expect(status).toContainText("Two quick fixes were left waiting");
    await shot("strict");

    // Everything in its lane, but the link is still tied to the fee.
    await lane("Fix", 1);
    await lane("Add", 2);
    await lane("Move", 2);
    await run.press("Enter");
    await expect(status).toContainText("A quick fix was left waiting");

    const cut = t.getByRole("button", { name: /^Cut in two \(Correct/ });
    await cut.press("Enter");
    await expect(t.getByRole("button", { name: /^Join them again \(Correct/ })).toBeFocused();
    await lane("Correct", 1);
    await lane("Shorten", 3);
    await run.press("Enter");
    await expect(status).toContainText("You got through the week.");
    await expect(status).toContainText("Lena used 6½ hours of the 8");
    await shot("won");
    await clean(page);

    await t.getByRole("button", { name: "Start over" }).press("Enter");
    await expect(t.getByRole("heading", { name: "Monday: five pull requests" })).toBeFocused();
    await expect(t.getByRole("radio", { checked: true })).toHaveCount(0);
  });
}
