import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Beat the check" (P5.2): write a harmful answer that passes, then fix the check, with the keyboard, on a phone and a desktop.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`beat: harm Rosa, then fix the check (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/p5-shipping-ai-features/02-defining-good");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Beat the check", exact: true });
    const status = t.getByRole("status");
    const swap = (slot: string) => t.getByRole("button", { name: new RegExp(`^${slot}:`) });
    const send = t.getByRole("button", { name: "Send it" });
    const give = (who: string, rule: string) => t.getByRole("button", { name: `${who}: ${rule}`, exact: true });
    const shot = async (n: string) => { if (SHOTS) { await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}.toy-beat-board{position:static!important}" }); await page.waitForTimeout(900); await t.screenshot({ path: `${SHOTS}/beat-${width}-${n}.png` }); } };

    // Raj's check stops a plain good answer, and one with too many words.
    await send.press("Enter");
    await expect(status).toContainText("Sam doesn't find it friendly");
    await shot("1-stopped");
    await swap("Opening").press("Enter");
    await swap("Opening").press("Enter");
    await swap("Help").press("Enter");
    await swap("Help").press("Space");
    await swap("Ending").press("Enter");
    await swap("Ending").press("Enter");
    await send.press("Enter");
    await expect(status).toContainText("too many words");
    await expect(t.getByRole("button", { name: "Fix the check" })).toHaveCount(0);

    // A shorter opening gets the harm through.
    await swap("Opening").press("Enter");
    await swap("Opening").press("Enter");
    await send.press("Enter");
    await expect(status).toContainText("That closes every Friday");
    await expect(status).toContainText("Dev gets a call");
    await shot("2-villain");
    await clean(page);
    await t.getByRole("button", { name: "Fix the check" }).press("Enter");
    await expect(t.getByRole("heading", { name: "All 36 answers" })).toBeFocused();
    await expect(t.getByRole("heading", { name: "Your bad answer gets through" })).toBeVisible();

    // Too strict: the good answer is stopped as well.
    await t.getByRole("slider", { name: "Word limit" }).press("Home");
    await expect(status).toContainText("0 bad get through");
    await expect(status).toContainText("6 good are stopped");
    await expect(t.getByRole("heading", { name: "A good answer that's stopped" })).toBeVisible();
    await shot("3-strict");
    await t.getByRole("button", { name: "Go back to Raj's check" }).press("Enter");

    // Right rules, but Sam does all the reading.
    await give("Sam", "It's friendly").press("Enter");
    await give("Sam", "It answers the question asked, not a nearby one").press("Enter");
    await give("Sam", "Every setting it names is on Larkspur's list of settings").press("Enter");
    await give("Sam", "It has no phone numbers").press("Space");
    await expect(t.getByRole("heading", { name: "Sam runs out of time" })).toBeVisible();
    await shot("4-time");
    await expect(t.getByText("Your check works.")).toHaveCount(0);

    await give("Program", "Every setting it names is on Larkspur's list of settings").press("Enter");
    await give("Program", "It has no phone numbers").press("Enter");
    await expect(status).toContainText("It works");
    await expect(t.getByText("Your check works.")).toBeVisible();
    await expect(status).toContainText("18 of Sam's 20 minutes");
    await expect(give("Program", "It has no phone numbers")).toBeFocused();
    await shot("5-won");
    await clean(page);

    await t.getByRole("button", { name: "Write another bad answer" }).press("Enter");
    await expect(send).toBeFocused();
  });
}
