import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The two-copies figure (U3.3): lose a change in one folder, then keep both with a copy each, by keyboard.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`copies: one folder, then a copy each (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/m/u3-scaling-yourself/02-two-agents-at-once");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const f = page.getByRole("figure", { name: /^With a copy each/ });
    const status = f.getByRole("status");
    const button = (name: string) => f.getByRole("button", { name, exact: true });
    const words = f.locator("dt");
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(500); await f.screenshot({ style: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden!important}", path: `${SHOTS}/copies-${width}-${n}.png` }); } };

    const folder = f.getByRole("region", { name: "The fair's folder" });
    await button("Save the page, raffle agent").press("Enter");
    await expect(folder).toContainText("Prizes: a bike and a kite");
    await expect(button("Saved, raffle agent")).toBeFocused();
    await button("Save the page, parking agent").press("Space");
    await expect(folder).toContainText("The raffle prizes are gone");
    await expect(folder).not.toContainText("a bike");
    await expect(status).toContainText("never had them");
    await clean(page);
    await shot("1-lost");

    await button("Give each agent a copy").press("Enter");
    await expect(button("Start again")).toBeFocused();
    await expect(f.getByRole("radio", { name: "In a copy each" })).toBeChecked();
    await expect(words).toHaveText(["worktree"]);
    await shot("2-copies");

    const main = f.getByRole("region", { name: "Main copy" });
    await button("Save a version, raffle agent").press("Enter");
    await expect(words).toHaveText(["worktree", "commit", "branch"]);
    await expect(main).not.toContainText("a bike");
    await expect(f.getByText("worktree-raffle")).toBeVisible();
    await shot("3-commit");
    await button("Commit, parking agent").press("Enter");
    await button("Bring it into the main copy, raffle agent").press("Enter");
    await expect(words).toHaveText(["worktree", "commit", "branch", "merge"]);
    await button("Merge, parking agent").press("Enter");
    await expect(main).toContainText("a bike");
    await expect(main).toContainText("Park behind the gym");
    await expect(status).toContainText("nothing was lost");
    await clean(page);
    await shot("4-merged");

    // Back to one folder with the arrow keys: it starts over.
    await f.getByRole("radio", { name: "In a copy each" }).press("ArrowLeft");
    await expect(folder).not.toContainText("a bike");
    await expect(status).toContainText("Neither has saved it yet");
  });
}
