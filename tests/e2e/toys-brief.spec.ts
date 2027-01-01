import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Order the right number of smoke alarms" (U1.2): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`brief: say what to count, look some up, then order (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u1-agent-craft/02-goal-a-way-to-check-it");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Order the right number of smoke alarms", exact: true });
    const status = t.getByRole("status");
    const main = t.locator(".toy-row button");
    const pick = async (from: string, times: number) => {
      await t.getByRole("radio", { name: from, exact: true }).focus();
      for (let i = 0; i < times; i++) await page.keyboard.press("ArrowRight");
    };
    const shot = async (n: string) => {
      if (!SHOTS) return;
      await page.waitForTimeout(500);
      await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
      await t.screenshot({ path: `${SHOTS}/brief-${width}-${n}.png` });
    };

    // A vague request gives a number and nothing to check it with.
    await expect(main).toHaveText("Order 12 alarms");
    await main.press("Enter");
    await expect(status).toContainText("nothing to check it with");
    await expect(main).toBeFocused();
    await shot("vague");

    // Ask to see what it counted, order anyway, and get sent to a message that shouldn't be there.
    await pick("the number", 2);
    await expect(status).toBeEmpty();
    await main.press("Enter");
    await expect(status).toContainText("Open the message from apartment 8.");
    await t.getByRole("button", { name: /^Apt 8, Mon/ }).press("Enter");
    await expect(t.getByText("burglar alarm")).toBeVisible();
    await shot("lost");

    // Say what counts and what to do with the unclear ones.
    await pick("anything about an alarm", 2);
    await pick("messages", 1);
    await expect(main).toHaveText("Order 8 alarms");
    await pick("(don't mention this)", 1);
    await expect(main).toHaveText("Order 6 alarms");

    // No message says that two of those have been replaced.
    await main.press("Enter");
    await expect(status).toContainText("How would the agent know?");
    await shot("untold");
    await pick("some have been replaced already", 1);
    await expect(main).toHaveText("Order 4 alarms");

    // The right number still has to be checked.
    await main.press("Enter");
    await expect(status).toContainText("without looking anything up");
    await t.getByRole("button", { name: "Apt 9" }).press("Enter");
    await t.getByRole("button", { name: "Apt 3, bedroom" }).press("Enter");
    await main.press("Enter");
    await expect(status).toContainText("That worked.");
    await expect(main).toBeFocused();
    await shot("won");
    await clean(page);
  });
}
