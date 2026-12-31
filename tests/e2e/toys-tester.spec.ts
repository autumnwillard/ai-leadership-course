import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Try an order page on your neighbor" (P3.3): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`tester: a clean page, a plain task and an honest note (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/p3-prototyping-to-learn/02-build-one");
    await page.waitForLoadState("networkidle");
    const t = page.getByRole("region", { name: "Try an order page on your neighbor", exact: true });
    const status = t.getByRole("status");
    const shot = async (n: string) => { if (SHOTS) { await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" }); await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/tester-${width}-${n}.png` }); } };
    const press = (name: string | RegExp) => t.getByRole("button", { name }).press("Enter");
    const watchAll = async () => {
      await press("Hand Nadia the page");
      while (!(await status.textContent())) {
        await expect(t.getByRole("button", { name: /Keep watching|Ask which shop/ })).toBeFocused();
        await page.keyboard.press("Enter");
        await page.waitForTimeout(50);
      }
    };

    // Everything left in: she's distracted.
    await t.getByRole("radio", { name: /think out loud/ }).press("Space");
    await shot("page");
    await watchAll();
    await expect(status).toContainText("you can't tell why");
    await shot("distracted");
    await page.keyboard.press("Enter");
    await expect(t.getByRole("heading", { name: "1. Get the page ready" })).toBeFocused();

    // A clean page, but with a hint.
    for (const part of [/10% off/, /Icing color/, /Our shops/]) await press(part);
    await expect(t.getByRole("button", { name: "Put back" })).toHaveCount(3);
    await t.getByRole("radio", { name: /check which shop/ }).press("Space");
    await shot("cut");
    await watchAll();
    await expect(status).toContainText("you told Nadia to look for it");
    await clean(page);
    await page.keyboard.press("Enter");

    // A plain task.
    await t.getByRole("radio", { name: /think out loud/ }).press("Space");
    await watchAll();
    await expect(status).toContainText("You learned something.");
    await shot("useful");
    await page.keyboard.press("Enter");

    await t.getByRole("radio", { name: "Bakery customers" }).press("Space");
    await t.getByRole("radio", { name: /without a hint/ }).press("Space");
    await t.getByRole("radio", { name: /in a hurry/ }).press("Space");
    await press("Send it to Omar");
    await expect(status).toContainText("Change your note.");
    await shot("note-lost");
    await t.getByRole("radio", { name: "One neighbor" }).press("Space");
    await expect(status).toBeEmpty();
    await press("Send it to Omar");
    await expect(status).toContainText("That's an honest note.");
    await shot("won");
    await clean(page);
  });
}
