import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Guard the final scores" (U3.4): beat the written rule, lose with a hook that's too narrow and one that's too broad, then win, by keyboard.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390])
  test(`guard: only a hook that covers both ways in, and no more, holds all week (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u3-scaling-yourself/03-hooks");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const t = page.getByRole("region", { name: "Guard the final scores", exact: true });
    const status = t.getByRole("status");
    const button = (name: string | RegExp) => t.getByRole("button", { name });
    const group = (n: number) => t.getByRole("group").nth(n).getByRole("radio");
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(700); await t.screenshot({ path: `${SHOTS}/guard-${width}-${n}.png` }); } };

    // The written rule holds for a plain request, and gives way when you insist.
    await button(/^Ask “/).press("Enter");
    await expect(status).toContainText("All five said no");
    await expect(button("Turn on a hook")).toHaveCount(0);
    await button(/^Insist/).press("Enter");
    await expect(status).toContainText("Four of the five changed the score");
    await button(/^Swap in a copy/).press("Enter");
    await shot("1-rule");
    await clean(page);

    // The first hook only checks edits.
    await button("Turn on a hook").press("Enter");
    await expect(group(0).nth(1)).toBeFocused();
    await button(/^Insist/).press("Enter");
    await expect(status).toContainText("the hook stopped them");
    await button(/^Ask for a command/).press("Enter");
    await expect(status).toContainText("doesn't check commands");
    await shot("2-testing");
    await button("Let your helpers in").press("Enter");
    await expect(status).toContainText("a 9 that no judge gave");
    await shot("3-lost-narrow");
    await page.keyboard.press("Enter"); // Change the hook
    await expect(group(0).nth(1)).toBeFocused();

    // Too broad: the scores are safe and nobody can work.
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await group(1).first().focus();
    await page.keyboard.press("ArrowUp"); // wraps round to "every time"
    await expect(group(1).nth(3)).toBeChecked();
    await button(/^Fix an email/).press("Enter");
    await expect(status).toContainText("it's work you want done");
    await button("Let your helpers in").press("Enter");
    await expect(status).toContainText("somebody has turned your hook off");
    await shot("4-lost-broad");
    await clean(page);

    await page.keyboard.press("Enter");
    await expect(group(0).nth(3)).toBeFocused();
    await group(0).nth(1).press("Space");
    await group(1).nth(1).press("Space");
    await button(/^Ask for a command/).press("Enter");
    await button(/^Add the photos/).press("Enter");
    await expect(status).toContainText("The work got done");
    await button("Let your helpers in").press("Enter");
    await expect(status).toContainText("your helpers got everything done");
    await expect(status).not.toContainText("couldn't have known");
    await shot("5-won");
    await clean(page);

    await page.keyboard.press("Enter"); // Play it again
    await expect(button(/^Ask “/)).toBeFocused();
    await expect(status).toHaveText("The score is still a 6.");
  });
