import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Lena's five repeated comments" (E3.2): lose twice, then win two ways with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`comments: lose, change, win (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/e3-review-quality-and-security/02-compile-a-review-comment");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Lena's five repeated comments", exact: true });
    const status = t.getByRole("status");
    const head = t.getByRole("heading", { level: 4 });
    const run = t.getByRole("button", { name: "Turn them on for next month" });
    const back = t.getByRole("button", { name: "Change your choices" });
    const show = async (name: string) => {
      await t.getByRole("list", { name: "Lena's comments" }).getByRole("button", { name }).press("Enter");
      await expect(head).toBeFocused();
    };
    /** From the option that's chosen now, press the arrow key until `text` is chosen. */
    const pick = async (text: RegExp) => {
      const want = t.getByRole("radio", { name: text });
      await t.locator("input:checked").focus();
      for (let i = 0; i < 4 && !(await want.isChecked()); i++) await page.keyboard.press("ArrowDown");
      await expect(want).toBeChecked();
    };
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/comments-${width}-${n}.png` }); } };

    await expect(status).toContainText("stop 0 of 15 mistakes");
    await shot("start");

    // Everything is left for Lena.
    await run.press("Enter");
    await expect(head).toBeFocused();
    await expect(status).toContainText("All three kinds of costly mistake reached clinics.");
    await shot("lost-lena");
    await back.press("Enter");

    // Broad checks: last month's changes show the false alarms, and next month the team switches them off.
    await pick(/with the word/);
    await expect(t.getByText("Blocked by mistake.", { exact: true })).toHaveCount(2);
    await expect(status).toContainText("stop 2 of 15 mistakes and block 2 good changes");
    await shot("broad");
    await show("The wrong time zone");
    await pick(/stop every new Date/);
    await show("A test switched off");
    await pick(/stop any change to a test/);
    await show("An unclear name");
    await pick(/data, temp, info/);
    await run.press("Enter");
    await expect(status).toContainText("the team stopped trusting them");
    await expect(t.getByText("The team switched your checks off.")).toBeVisible();
    await shot("lost-noisy");
    await clean(page);
    await back.press("Enter");

    // Both mistakes made impossible would take too long.
    await show("Private details in the log");
    await pick(/Change the log itself/);
    await show("The wrong time zone");
    await pick(/one shared time function/);
    await expect(run).toBeDisabled();
    await expect(t).toContainText("You only have 3 days.");
    await shot("over");

    // One made impossible, and two exact checks.
    await show("Private details in the log");
    await pick(/given client.phone/);
    await show("A test switched off");
    await pick(/stop test.skip/);
    await show("An unclear name");
    await pick(/Leave it for Lena/);
    await run.press("Enter");
    await expect(status).toContainText("No costly mistake reached a clinic, and your checks are still on.");
    await expect(status).toContainText("It took 3 days of work, and 1 good change was blocked by mistake.");
    await shot("won");
    await clean(page);
    await back.press("Enter");

    // Three checks win too, at a different cost.
    await show("The wrong time zone");
    await pick(/reminders and bookings folders/);
    await run.press("Enter");
    await expect(status).toContainText("It took 1½ days of work, and 3 good changes were blocked by mistake.");
    await expect(status).toContainText("a feature that no clinic needed went out");
    await shot("won-checks");
    await clean(page);
    if (SHOTS) await page.locator("figure.hz").screenshot({ path: `${SHOTS}/figure-${width}.png` });
  });
}
