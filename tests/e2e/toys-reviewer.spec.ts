import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Build a menu checker" (U3.8): lose, change the parts and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`reviewer: each part fixes its own problem (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u3-scaling-yourself/08-build-a-reviewer");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const t = page.getByRole("region", { name: "Build a menu checker", exact: true });
    const go = t.getByRole("button", { name: "Try it on both menus" });
    const status = t.getByRole("status");
    const box = (name: string | RegExp) => t.getByRole("checkbox", { name });
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/reviewer-${width}-${n}.png` }); } };

    await go.press("Enter");
    await expect(status).toContainText("never used the checker");
    await expect(go).toBeFocused();
    await shot("1-unused");

    await t.getByRole("radio", { name: /Use before a menu is printed/ }).press("Space");
    await expect(status).toContainText("try it again"); // the old result is gone
    await go.press("Enter");
    await expect(status).toContainText("changed your files");
    await shot("2-edits");

    await box(/^Edit files/).press("Space");
    await box(/^Run commands/).press("Space");
    await box(/^Compare each dish/).press("Space");
    await go.press("Enter");
    await expect(status).toContainText("can't tell what matters");
    await shot("3-buried");

    await box(/^Be thorough/).press("Space");
    await box(/^Skip fonts/).press("Space");
    await box(/^For each mistake/).press("Space");
    await go.press("Enter");
    await expect(status).toContainText("Passed on 1 of 2 menus.");
    await shot("4-one");

    await box(/^If nothing is wrong/).press("Space");
    await go.press("Enter");
    await expect(status).toContainText("Passed on both menus.");
    await expect(t.getByText("Failed", { exact: true })).toHaveCount(0);
    await shot("5-won");
    await clean(page);
  });
}

test("reviewer: ticking everything loses, even with “Don't change any files”", async ({ page }) => {
  await page.goto("/m/u3-scaling-yourself/08-build-a-reviewer");
  await page.waitForLoadState("networkidle");
  const t = page.getByRole("region", { name: "Build a menu checker", exact: true });
  await t.getByRole("radio", { name: /Use before a menu is printed/ }).check();
  for (const b of await t.getByRole("checkbox").all()) await b.check();
  await t.getByRole("button", { name: "Try it on both menus" }).click();
  await expect(t.getByRole("status")).toContainText("Passed on 0 of 2 menus.");
  await expect(t.getByRole("status")).toContainText("still able to change them");
});
