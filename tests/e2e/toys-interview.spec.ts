import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Talk to Nell" (P2.2): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`interview: be agreed with, then follow one call (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/m/p2-ai-in-your-product-process/02-discovery-without-fake-customers");
    await page.waitForLoadState("networkidle");
    const t = page.getByRole("region", { name: "Talk to Nell", exact: true });
    const status = t.getByRole("status");
    const shot = async (n: string) => {
      if (!SHOTS) return;
      await page.waitForTimeout(1800);
      await page.screenshot({ path: `${SHOTS}/interview-${width}-${n}-view.png` });
      const s = await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
      await t.screenshot({ path: `${SHOTS}/interview-${width}-${n}.png` });
      await s.evaluate((e) => (e as Element).remove());
    };
    const ask = async (name: string | RegExp, reply: string) => {
      await t.getByRole("button", { name }).press("Enter");
      await expect(status).toContainText(reply);
      await expect(t.getByRole("heading", { name: /What do you do next|at the door/ })).toBeFocused();
      await expect(status).toBeInViewport({ ratio: 0.9 });
    };
    const quiet = "Say nothing and wait";

    // Suggest answers, and Nell is polite.
    await shot("start");
    await ask(/find the link confusing/, "It could be clearer.");
    await ask(quiet, "did you want to ask me something else?");
    await ask(/make the link easier/, "Bigger buttons?");
    await ask(/second reminder/, "That sounds useful.");
    await shot("mid");
    await ask(/Monday mornings/, "Mondays are busy");
    await ask(quiet, "did you want to ask me something else?");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(status).toContainText("You had a nice chat.");
    await expect(t.getByRole("heading", { name: "You had a nice chat." })).toBeFocused();
    await shot("lost");
    await clean(page);

    // Let a guess hang in the air, then follow the call.
    await t.getByRole("button", { name: "Try the interview again" }).press("Enter");
    await expect(t.getByRole("heading", { name: /6 turns left/ })).toBeFocused();
    await ask(/Why do your clients phone/, "Habit, I think.");
    await ask(quiet, "the one yesterday had tried the link");
    await ask(/when you picked up/, "telling me to phone you");
    await shot("follow");
    await ask(quiet, "It does do that.");
    await ask(/sent the link/, "Hang on.");
    await shot("aha");
    await clean(page);
    await t.getByRole("button", { name: /Thank Nell/ }).press("Enter");
    await expect(status).toContainText("You found out why.");
    await expect(t.getByRole("listitem").filter({ hasText: "Nell is guessing" })).toHaveCount(1);
    await shot("won");
    await clean(page);
  });
}
