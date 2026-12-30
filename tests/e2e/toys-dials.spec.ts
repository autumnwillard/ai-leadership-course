import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Set the dials for four AI jobs" (J1.1): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`dials: every job needs its own setting (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/j1-concepts-that-drive-decisions/01-tiers-effort-and-the-costqualityspeed-dial");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Set the dials for four AI jobs", exact: true });
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const say = t.getByRole("status");
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(900); await t.screenshot({ path: `${SHOTS}/dials-${width}-${n}.png` }); } };
    const job = (name: string) => t.getByRole("button", { name: new RegExp(`^${name}`) }).press("Enter");
    // Arrow keys move a radio, from the right-hand end.
    const back = async (dial: string, steps: number) => {
      const g = t.getByRole("radiogroup", { name: dial });
      await g.getByRole("radio", { checked: true }).focus();
      for (let i = 0; i < steps; i++) await page.keyboard.press("ArrowLeft");
    };
    const run = async () => { const b = t.getByRole("button", { name: "Test this setting" }); await b.focus(); await page.keyboard.press("Enter"); };
    const go = () => t.getByRole("button", { name: "Run all four for a month" }).press("Enter");

    // Everything on the small model at low effort: cheap, and nobody checked.
    for (const name of ["Label messages", "Live help", "Check contracts", "Sum up accounts"]) {
      await job(name);
      await back("Model", 2);
      await back("Effort", 3);
    }
    await expect(t.getByText("Within budget")).toBeVisible();
    await go();
    await expect(t.getByRole("heading", { name: "A month later, there's a problem" })).toBeFocused();
    await expect(t.getByText("it needed 95")).toHaveCount(0);
    await shot("lost");
    await t.getByRole("button", { name: "Try again" }).press("Enter");
    await expect(t.getByRole("button", { name: /^Label messages/ })).toBeFocused();
    await expect(t.getByText("7 tests left")).toBeVisible();

    await back("Model", 2);
    await back("Effort", 3);
    await run();
    await expect(say).toContainText("96 of 100 labels right");
    await expect(t.getByRole("button", { name: "Tested" })).toBeFocused();

    await job("Live help");
    await expect(say).toContainText("the limit is 5");
    await back("Model", 1);
    await expect(say).toContainText("already too long");
    await back("Effort", 3);
    await run();
    await expect(say).toContainText("good enough");

    await job("Check contracts");
    await back("Effort", 2);
    await run();
    await expect(say).toContainText("3 short of the 97");
    await shot("short");
    await back("Effort", 0); // focus only
    await page.keyboard.press("ArrowRight");
    await run();

    await job("Sum up accounts");
    await back("Model", 1);
    await back("Effort", 1);
    await run();
    await expect(say).toContainText("92 of 100");
    await expect(t.getByText("2 tests left")).toBeVisible();
    await shot("ready");
    await clean(page);
    await go();
    await expect(t.getByRole("heading", { name: "A month later, all four jobs are working" })).toBeFocused();
    await shot("won");
    await clean(page);
  });
}
