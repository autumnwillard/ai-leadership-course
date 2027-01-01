import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Five Mondays" (U2.1): lose, start over and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  // Next drops the page title for a moment while it refreshes, so scan again if that's when we looked.
  await expect(async () => {
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  }).toPass({ timeout: 20_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`mondays: the log shows what to put in the folder (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u2-your-work-with-agents/07-your-agent-setup");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Five Mondays", exact: true });
    const status = t.getByRole("status");
    const monday = (n: number) => t.getByRole("heading", { name: `Monday ${n}: the agent's message` });
    const shot = async (n: string) => { if (SHOTS) { await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" }); await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/mondays-${width}-${n}.png` }); } };
    // Focus moves to the new message a frame later. Wait for it before the next key press.
    const add = async (name: RegExp, next: number) => {
      await t.getByRole("button", { name }).press("Enter");
      await expect(monday(next)).toBeFocused();
    };

    await expect(status).toContainText("22 minutes");
    await shot("start");

    // The two that don't help: one was only true once, and the other says what the agent already knows.
    await add(/note about parking/, 2);
    await expect(status).toContainText("only true on the first Monday");
    await add(/guide to good writing/, 3);
    await expect(status).toContainText("just as long without");
    await shot("no-help");
    await add(/The steps/, 4);
    await add(/Who reads it/, 5);
    await expect(t.getByText("You still had to fix the fifth message.")).toBeVisible();
    await expect(t.getByText("(again)").first()).toBeVisible();
    await shot("lost");
    await clean(page);

    await t.getByRole("button", { name: "Start over" }).press("Enter");
    await expect(monday(1)).toBeFocused();
    await add(/The steps/, 2);
    await add(/Who reads it/, 3);
    await add(/message that went well/, 4);
    await add(/A rule/, 5);
    await expect(status).toContainText("There's nothing to fix.");
    await expect(t.getByText("You can send this one as it is.")).toBeVisible();
    await shot("won");
    await clean(page);

    if (SHOTS) {
      await page.screenshot({ path: `${SHOTS}/u2-1-${width}.png`, fullPage: true });
      await page.goto("/m/u2-your-work-with-agents/05-package-it");
      await page.waitForLoadState("networkidle");
      await page.screenshot({ path: `${SHOTS}/u2-7-${width}.png`, fullPage: true });
    }
  });
}
