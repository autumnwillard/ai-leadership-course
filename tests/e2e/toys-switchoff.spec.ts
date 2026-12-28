import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Write the rule for switching it off" (P5.6): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`switchoff: it takes two clear rules (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/p5-shipping-ai-features/06-when-its-wrong-and-launch-or-not");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const t = page.getByRole("region", { name: "Write the rule for switching it off", exact: true });
    const status = t.getByRole("status");
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/switchoff-${width}-${n}.png` }); } };
    const pick = (name: string | RegExp) => t.getByRole("radio", { name, exact: true }).press("Space");
    const playIt = async () => {
      await t.getByRole("button", { name: /^Play the four weeks/ }).press("Enter");
      await page.keyboard.press("Enter"); // the same button now skips to the end, and keeps focus
      await expect(t.getByRole("button", { name: "Play the four weeks again" })).toBeFocused();
    };

    // Jordan's rule: the team argues while clinics are hit.
    await playIt();
    await expect(status).toContainText("13 clinics texted all their clients by mistake.");
    await shot("draft");

    // A hair trigger switches off answers that were right.
    await pick(/thumbs down/);
    await pick("Sam, from Support");
    await pick("The same day");
    await playIt();
    await expect(status).toContainText("lost help that was working for 8 days");
    await shot("thumbs");

    // One good rule stops the sudden problem but not the slow one.
    await pick(/send something by mistake/);
    await pick("Only the type that went wrong");
    await playIt();
    await expect(status).toContainText("None of your rules noticed");
    await expect(status).not.toContainText("clinics");
    await shot("one-rule");

    await t.getByRole("button", { name: "+ Add a second rule" }).press("Enter");
    await t.getByRole("button", { name: /^Play the four weeks/ }).press("Enter");
    await expect(status).toContainText("Rule 2 doesn't say what has to happen yet.");
    await pick(/fewer than 90% pass/);
    await playIt();
    await expect(status).toContainText("Both problems were stopped the day they were found.");
    await shot("won");
    await clean(page);
  });
}
