import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Eight weeks with 40 people" (L1.1): require it and watch the wrong number go up, then a good plan, by keyboard, on a phone and a desktop.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`rollout: a rule, then a plan that lasts (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/l1-leading-adoption/01-adoption-is-social-and-the-rollout-shape");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const t = page.getByRole("region", { name: "Eight weeks with 40 people", exact: true });
    const status = t.getByRole("status");
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(700); await t.screenshot({ path: `${SHOTS}/rollout-${width}-${n}.png` }); } };
    const team = (name: string) => t.getByRole("button", { name: new RegExp(`^${name}`) }).press("Enter");
    const move = (name: string) => t.getByRole("button", { name: new RegExp(`^${name}`) }).press("Enter");
    await t.scrollIntoViewIfNeeded();
    if (SHOTS) await page.waitForTimeout(1500); // the step fades in
    await shot("start");

    await team("Support");
    await expect(t.getByRole("button", { name: /^Have somebody show their work/ })).toHaveAttribute("aria-disabled", "true");
    await move("Require it every week");
    await expect(t.getByRole("definition").first()).toContainText("38 of 40");
    await expect(t.getByRole("definition").last()).toContainText("6 of 40");
    await expect(t.getByRole("button", { name: /^Require it every week/ })).toBeFocused();
    await team("Engineering");
    for (let i = 0; i < 3; i++) await move("Have somebody show their work");
    await shot("middle");
    await clean(page);
    await team("Product");
    for (let i = 0; i < 4; i++) await move("Have somebody show their work");
    await expect(t.getByRole("heading", { name: "Three months later" })).toBeFocused();
    await expect(status).toContainText("Nearly everybody opens it, and few people use it");
    await shot("required");

    await move("Start the eight weeks again");
    await expect(t.getByRole("heading", { name: "Weeks 1 and 2" })).toBeFocused();
    await team("Support");
    await move("Ask the five managers to go first");
    await move("Have somebody show their work");
    await expect(t.getByRole("heading", { name: "Weeks 3 and 4" })).toBeVisible();
    await move("Move a deadline");
    await move("Agree when not to use it");
    await move("Have somebody show their work");
    await team("Engineering");
    await move("Have somebody show their work");
    await move("Put it in the weekly meeting");
    await team("Dispatch");
    await move("Sit with two people");
    await expect(status).toContainText("It's part of how most teams work");
    await shot("wide");
    await clean(page);
  });
}
