import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Plan the first quarter" (P1.4): lose Brightpath, then find a good quarter with the keyboard, on a phone and a desktop.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`bets: choose, learn and stop (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/p1-how-ai-is-changing-product/04-choose-what-to-build");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Plan the first quarter", exact: true });
    const status = t.getByRole("status");
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(600); await t.screenshot({ path: `${SHOTS}/bets-${width}-${n}.png` }); } };
    const pick = async (name: RegExp) => {
      const b = t.getByRole("button", { name });
      await b.press("Enter");
      await expect(b).toHaveAttribute("aria-pressed", "true");
    };
    const start = (month: string) => t.getByRole("button", { name: `Start ${month}` }).press("Enter");

    await shot("start");
    await clean(page);
    await expect(t.getByRole("button", { name: "Start January" })).toBeDisabled();

    // The exciting demo first: Brightpath leaves, and one customer uses the assistant.
    await pick(/^Build it this month 3 weeks ?: Jordan's/);
    await expect(t.getByRole("button", { name: /^Build it this month 3 weeks ?: Let clients/ })).toBeDisabled();
    await start("January");
    await expect(t.getByRole("heading", { name: "The end of January: what you've learned" })).toBeFocused();
    await expect(status).toContainText("Brightpath didn't renew");
    await pick(/^Carry on this month 3 weeks ?: Jordan's/);
    await start("February");
    await pick(/^Build it this month 3 weeks ?: Save answers/);
    await start("March");
    await expect(status).toContainText("You lost your biggest customer.");
    await shot("lost");
    await t.getByRole("button", { name: "Plan it again" }).press("Enter");
    await expect(t.getByRole("heading", { name: "December: four ideas" })).toBeFocused();

    // Start the fix, then stop it half built when the news changes what it's worth.
    await pick(/^Build it this month 3 weeks ?: Finish the Outlook/);
    await pick(/^Try a plain page/);
    await start("January");
    await expect(status).toContainText("moving to a newer Outlook server in the middle of March");
    await shot("january");
    await clean(page);
    await pick(/^Build it this month 3 weeks ?: Let clients/);
    await start("February");
    await expect(status).toContainText("You stopped the Outlook fix");
    await pick(/^Carry on this month 3 weeks ?: Let clients/);
    await start("March");
    await expect(t.getByRole("heading", { name: "March 31: how it turned out" })).toBeFocused();
    await expect(status).toContainText("A good quarter: clients can move their own appointments.");
    await expect(t).toContainText("45 new customers gave up");
    await expect(t).toContainText("Good quarters you've found: 1 of 3");
    await shot("good");
    await clean(page);
  });
}
