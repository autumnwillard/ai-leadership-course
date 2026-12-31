import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The P5 toys: win each one with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
const M = "/m/p5-shipping-ai-features";
test.describe.configure({ timeout: 90_000 });

const toy = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

async function finish(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("cost: only a cheaper model and a loose cap make the heavy account pay", async ({ page }) => {
      await page.goto(`${M}/05-what-each-use-costs`);
      const t = toy(page, "Can the heaviest account pay its way?");
      const cap = t.getByRole("slider", { name: /Cap for each person/ });
      await t.getByRole("slider", { name: /Questions each person asks/ }).focus();
      await page.keyboard.press("End");
      await expect(t.getByTestId("ai")).toHaveText("$75");
      await expect(t.getByText("You lose")).toBeVisible();
      if (SHOTS) await t.screenshot({ path: `${SHOTS}/cost-lose-${width}.png` });
      await cap.focus();
      for (let i = 0; i < 9; i++) await page.keyboard.press("ArrowLeft");
      await expect(t.getByTestId("left")).toHaveText("$10"); // capped at 60: pays, but turns too many away
      await expect(t.getByRole("status")).toContainText("turned away for 90");
      await t.getByRole("radio", { name: "Same for all" }).focus();
      await page.keyboard.press("ArrowRight");
      await expect(t.getByTestId("ai")).toHaveText("$17.40");
      await cap.focus();
      for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");
      await expect(t.getByRole("status")).toContainText("You did it.");
      if (SHOTS) await t.screenshot({ path: `${SHOTS}/cost-win-${width}.png` });
      await finish(page);
    });

    test("outputs: grade twelve, sort six, fix the harmful one first", async ({ page }) => {
      await page.goto(`${M}/03-read-the-outputs`);
      const t = toy(page, "Read twelve answers");
      const fails = [1, 3, 4, 7, 9, 10];
      for (let i = 1; i <= 12; i++) {
        await expect(t.getByRole("heading", { name: `Answer ${i} of 12` })).toBeVisible();
        if (i === 5) {
          await t.getByRole("button", { name: "Fail", exact: true }).press("Enter"); // a correct "no" is a pass
          await expect(t.getByRole("status")).toContainText("Look again.");
          if (SHOTS) await t.screenshot({ path: `${SHOTS}/out-wrong-${width}.png` });
        }
        await t.getByRole("button", { name: fails.includes(i) ? "Fail" : "Pass", exact: true }).press("Enter");
        await expect(t.getByRole("status")).toContainText("Right.");
        await t.getByRole("button", { name: i === 12 ? "Sort the failures" : "Next answer" }).press("Enter");
      }
      const pile = (name: RegExp) => t.getByRole("button", { name });
      const [setup, setting, warning] = [/^Wrong plan/, /^Made-up/, /^Clients get/];
      await expect(t.getByRole("heading", { name: "Failure 1 of 6: which pile is it?" })).toBeFocused();
      await pile(warning).press("Enter");
      await expect(t.getByRole("status")).toContainText("Not that pile.");
      for (const p of [setup, setup, setup, setting, setting]) await pile(p).press("Enter");
      if (SHOTS) await t.screenshot({ path: `${SHOTS}/out-sort-${width}.png` });
      await pile(warning).press("Enter");
      await pile(setup).press("Enter");
      await expect(t.getByRole("status")).toContainText("the biggest pile");
      await pile(warning).press("Enter");
      await expect(t.getByRole("status")).toContainText("can't be undone");
      if (SHOTS) await t.screenshot({ path: `${SHOTS}/out-win-${width}.png` });
      await finish(page);
      await t.getByRole("button", { name: "Start over" }).press("Enter");
      await expect(t.getByRole("heading", { name: "Answer 1 of 12" })).toBeVisible();
    });

    test("one number for everybody, then the same patients by age", async ({ page }) => {
      await page.goto(`${M}/03-read-the-outputs`);
      await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
      const f = page.getByRole("figure", { name: /can hide a gap/ });
      await expect(f.getByRole("status")).toContainText("40 of 100");
      await f.getByRole("radio", { name: "Everybody together" }).focus();
      await page.keyboard.press("ArrowRight");
      await expect(f.getByRole("status")).toContainText("6 of 40 were offered a slot, or 15%");
      if (SHOTS) await f.screenshot({ path: `${SHOTS}/agegap-${width}.png`, style: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
      await finish(page);
    });
  });
}
