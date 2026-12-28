import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Send it back to what it missed" (U1.1): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`trace: send the agent back to the two files it missed (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u1-agent-craft/01-the-agent-loop-felt");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Send it back to what it missed", exact: true });
    const status = t.getByRole("status");
    const main = t.locator(".trace-send button");
    const claim = (text: string) => t.locator(".trace-claims li").filter({ hasText: text });
    const guess = (text: string) => claim(text).getByRole("button", { name: "It guessed this" }).press("Enter");
    const lookIn = async (text: string, name: string) => {
      const s = claim(text).getByRole("combobox", { name: "Where should it look?" });
      await s.focus();
      await page.keyboard.type(name);
      await expect(s).toHaveValue(name);
    };
    const shot = async (n: string) => {
      if (!SHOTS) return;
      await page.waitForTimeout(500);
      await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
      await t.screenshot({ path: `${SHOTS}/trace-${width}-${n}.png` });
    };

    // Asking if it's sure opens nothing.
    await main.press("Enter");
    await expect(status).toContainText("it's all correct");
    await expect(status).toContainText("It didn't open anything");
    await expect(main).toBeFocused();
    await shot("sure");
    await page.keyboard.press("Enter");
    await expect(status).toBeEmpty();

    // The part-read contract shows where the agent stopped.
    await t.getByRole("button", { name: /^hall-contract/ }).press("Enter");
    await expect(t.getByText("Lines 41 to 96: the agent didn't read these.")).toBeVisible();

    // One right file, one wrong one.
    await guess("food allergy");
    await lookIn("food allergy", "guest-forms.txt");
    await guess("until 6:00");
    await lookIn("until 6:00", "hall-flyer.txt");
    await main.press("Enter");
    await expect(status).toContainText("Not yet.");
    await expect(status).toContainText("your own hours are in your contract");
    await expect(claim("nut allergy")).toContainText("Corrected:");
    await shot("lost");

    await page.keyboard.press("Enter"); // go back and change it
    await lookIn("until 6:00", "hall-contract.txt");
    await main.press("Enter");
    await expect(status).toContainText("That worked.");
    await expect(claim("4:00 p.m.")).toContainText("Corrected:");
    await expect(t.getByText("everybody has to be out by 4:00 p.m.")).toBeVisible();
    await expect(main).toBeFocused();
    await shot("won");
    await clean(page);
  });
}
