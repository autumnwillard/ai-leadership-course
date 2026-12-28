import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// U3.7: write a subagent's message, then check its report. Lose, retry and win both with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
const LESSON = "/m/u3-scaling-yourself/07-brief-a-subagent";
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`handover: only what's still true gets the subagent to a good place (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(LESSON);
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Find a place for twelve people", exact: true });
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/handover-${width}-${n}.png` }); } };
    const line = (text: string) => t.locator(".handover-chat").getByRole("button", { name: text });
    const sendIt = t.getByRole("button", { name: "Send the subagent" });
    const result = t.getByRole("status");

    // An empty message: the subagent picks a place that's wrong in every way.
    await sendIt.press("Enter");
    await expect(result).toContainText("If you book The Attic");
    await expect(result.locator(".handover-end li")).toHaveCount(5);
    await expect(sendIt).toBeFocused();
    await shot("empty");

    // The whole conversation: nothing fits.
    const all = t.locator(".handover-chat button");
    for (let i = 0; i < (await all.count()); i++) await all.nth(i).press("Space");
    await sendIt.press("Enter");
    await expect(result).toContainText("The subagent found nothing.");
    await shot("everything");

    // Without the old ideas, but still trusting that it would say if it wasn't sure.
    await line("Friday, June 11").press("Space");
    await line("a kitchen").press("Space");
    await line("couldn't find out").press("Space");
    await sendIt.press("Enter");
    await expect(result).toContainText("If you book The Orchard");

    await line("couldn't find out").press("Space");
    await sendIt.press("Enter");
    await expect(result).toContainText("That message works.");
    await shot("won");
    await clean(page);
  });

  test(`handover: three look-ups are enough if you pick the right ones (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(LESSON);
    await page.waitForLoadState("networkidle");
    const t = page.getByRole("region", { name: "Check the report before you pay", exact: true });
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/report-${width}-${n}.png` }); } };
    const look = async (claim: string, answer: string) => {
      await t.getByRole("listitem").filter({ hasText: claim }).getByRole("button", { name: /^Look it up/ }).press("Enter");
      await expect(t.locator(".handover-found p:focus")).toBeVisible();
      await t.getByRole("group", { name: `Is this right: ${claim}` }).getByRole("button", { name: answer }).press("Enter");
    };

    await look("It seats 20.", "This backs it up");
    await look("It costs $540", "This backs it up");
    await look("The garden", "This doesn't");
    await expect(t.getByRole("button", { name: /^Look it up/ }).first()).toBeDisabled();
    await t.getByRole("button", { name: "Book Mill House" }).press("Enter");
    await expect(t.getByRole("status")).toContainText("June 10 goes wrong.");
    await expect(t.getByRole("button", { name: "Try again" })).toBeFocused();
    await shot("lost");

    await page.keyboard.press("Enter");
    await look("There are no stairs.", "This doesn't");
    await look("It's free on Thursday", "This doesn't");
    await t.getByRole("button", { name: "Send the report back" }).press("Enter");
    await expect(t.getByRole("status")).toContainText("You caught both before you paid.");
    await shot("won");
    await clean(page);
  });
}
