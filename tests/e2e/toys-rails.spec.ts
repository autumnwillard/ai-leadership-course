import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Step in at the right time" (U1.5): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`rails: each run needs its own move (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u1-agent-craft/05-off-the-rails");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Step in at the right time", exact: true });
    const main = t.locator(".toy-rails-ctl button").first();
    const move = (name: string) => t.getByRole("button", { name: new RegExp(`^${name}`) });
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/rails-${width}-${n}.png` }); } };
    const letItRun = async (times: number) => { for (let i = 0; i < times; i++) await main.press("Enter"); };

    // Interrupting too late leaves the bad edit in. Focus lands on the way to try again.
    await letItRun(4);
    await move("Interrupt").press("Enter");
    await expect(t.getByRole("status")).toContainText("already in your files");
    await expect(main).toBeFocused();
    await shot("late");
    await page.keyboard.press("Enter"); // try again
    await letItRun(3);
    await move("Interrupt").press("Space");
    await expect(t.getByRole("status")).toContainText("That worked.");
    await shot("interrupt");

    await page.keyboard.press("Enter"); // on to run 2
    await letItRun(5);
    await move("Rewind").press("Enter");
    await expect(t.getByRole("status")).toContainText("That worked.");
    await expect(t.getByText("Undone")).toHaveCount(4);
    await shot("rewind");

    await page.keyboard.press("Enter"); // on to run 3
    await letItRun(5);
    await move("Start over").press("Enter");
    await expect(t.getByRole("status")).toContainText("That worked.");
    await expect(t.getByText("You got all three.")).toBeVisible();
    await shot("restart");
    await clean(page);
  });
}

test("rails: never stepping in loses the run", async ({ page }) => {
  await page.goto("/m/u1-agent-craft/05-off-the-rails");
  await page.waitForLoadState("networkidle");
  const t = page.getByRole("region", { name: "Step in at the right time", exact: true });
  for (let i = 0; i < 6; i++) await t.getByRole("button", { name: "Let it keep going" }).click();
  await expect(t.getByRole("status")).toContainText("It finished without you.");
  await t.getByRole("button", { name: "Try this run again" }).click();
  await expect(t.getByRole("log").getByRole("listitem")).toHaveCount(1);
});
