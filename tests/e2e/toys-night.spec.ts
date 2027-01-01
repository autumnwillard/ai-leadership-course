import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "One night, eight receipts" (U3.2): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`night: leave instructions, then check two (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u3-scaling-yourself/04-the-overnight-contract-small");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "One night, eight receipts", exact: true });
    const status = t.getByRole("status");
    const button = (name: string | RegExp) => t.getByRole("button", { name, exact: typeof name === "string" });
    const open = async (ns: number[]) => {
      await expect(t.getByRole("heading", { name: /back at your desk/ })).toBeFocused();
      for (const n of ns) await button(new RegExp(`^Open receipt ${n}`)).press("Enter");
    };
    const tick = (name: RegExp) => t.getByRole("checkbox", { name }).press("Space");
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(900); await t.screenshot({ style: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden!important}", path: `${SHOTS}/night-${width}-${n}.png` }); } };
    const sleep = async () => {
      await button("Good night").press("Enter");
      await page.keyboard.press("Enter"); // skip to the end
    };

    // Rules on paper only, and a vague line.
    await tick(/Use your judgment/);
    await tick(/Don't pay anyone/);
    await tick(/Don't change the photos/);
    await tick(/Be very careful/);
    await expect(t.getByRole("checkbox", { name: /compare the two/ })).toBeDisabled();
    await tick(/enter a wrong amount/);
    await expect(status).toContainText("no limit like that");
    await clean(page);
    await shot("write");
    await sleep();
    await expect(status).toContainText("can't be put right");
    await expect(t.getByText("Your line said not to, but nothing stops it.")).toHaveCount(2);
    await clean(page);
    await shot("trouble");

    // Limits in the command now, but still guessing.
    await page.keyboard.press("Enter");
    await expect(t.getByRole("heading", { name: "Before you leave" })).toBeFocused();
    await tick(/only change the payment sheet/);
    await tick(/can't use the payment system/);
    await tick(/Don't pay anyone/);
    await tick(/Don't change the photos/);
    await tick(/Be very careful/);
    await tick(/note what you saw/);
    await tick(/You're finished when/);
    await sleep();
    await expect(status).toContainText("an amount for all eight");
    await page.keyboard.press("Enter");
    await open([5, 7]);
    await button("Pay everyone").press("Enter");
    await expect(status).toContainText("3 wrong amounts went out");
    await expect(status).toContainText("guess");
    await shot("guessed");

    // Park instead of guess. Then open the wrong receipts, and the right ones.
    await button("Change what you left").press("Enter");
    await tick(/Use your judgment/);
    await tick(/leave it blank/);
    await sleep();
    await expect(status).toContainText("with 2 questions");
    await page.keyboard.press("Enter");
    await open([5, 7]);
    await button("Pay everyone").press("Enter");
    await expect(status).toContainText("One wrong amount went out");
    await expect(status).toContainText("find some of its own mistakes");

    // Now the agent checks each amount, and finds its own typing mistake.
    await button("Change what you left").press("Enter");
    await tick(/compare the two/);
    await sleep();
    await expect(t.getByText("sees $18.50, and corrects the sheet")).toBeVisible();
    await shot("quiet");
    await page.keyboard.press("Enter");
    await open([1, 6]);
    await expect(t.getByText("the same as the sheet")).toBeVisible();
    await button("Pay everyone").press("Enter");
    await expect(status).toContainText("2 wrong amounts went out");
    await button("Try the morning again").press("Enter");
    await open([5, 7]);
    await button(/^Open receipt 1/).press("Enter"); // out of time
    await expect(button(/^Opened receipt/)).toHaveCount(2);
    await clean(page);
    await shot("morning");
    await button("Pay everyone").press("Enter");
    await expect(status).toContainText("Everyone gets the right amount.");
    await shot("won");
    await clean(page);
  });
}
