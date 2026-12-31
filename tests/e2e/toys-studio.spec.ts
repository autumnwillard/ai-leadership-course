import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// E2.2's two toys, by keyboard, on a phone and a desktop: "Leave the studio to strangers" and "Find the three guesses".
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

async function open(page: Page, width: number, name: string) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/m/e2-team-workflows-that-work/02-the-repo-is-the-interface");
  await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
  const t = page.getByRole("region", { name, exact: true });
  const shot = async (n: string) => {
    if (!SHOTS) return;
    await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" });
    await t.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    await t.screenshot({ path: `${SHOTS}/${width}-${n}.png` });
  };
  return { t, shot };
}

for (const width of [1280, 390]) {
  test(`studio: tell everybody, build the strongest, and two good weeks (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Leave the studio to strangers");
    const status = t.getByRole("status");
    const press = (name: string) => t.getByRole("button", { name }).press("Enter");
    const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday"];
    async function week(picks: string[], shots?: string) {
      for (const [i, pick] of picks.entries()) {
        await expect(t.getByRole("heading", { name: new RegExp(`^${DAYS[i]}`) })).toBeVisible();
        if (i < 3) await expect(t.getByRole("button", { name: "Close for the night" })).toBeDisabled();
        await t.getByRole("radio", { name: new RegExp(`^${pick}`) }).press("Space");
        if (shots && i === 3) await shot(shots);
        await press(i < 3 ? "Close for the night" : "Go away for a week");
      }
    }

    await shot("studio-1-start");
    await week(["Tell Nell", "Tell Bo", "Tell Cleo", "Tell Dov"]);
    await expect(t.getByRole("heading", { name: "Everybody had to learn it again" })).toBeFocused();
    await expect(status).toContainText("0 of 20 good");
    await press("Try another week");
    await expect(t.getByRole("heading", { name: /^Monday/ })).toBeFocused();

    // The strongest thing every evening leaves no time for the latch.
    for (const [i, pick] of ["Set up", "Cut a", "Move the"].entries()) {
      await t.getByRole("radio", { name: new RegExp(`^${pick}`) }).press("Space");
      await press("Close for the night");
      await expect(t.getByRole("heading", { name: new RegExp(`^${DAYS[i + 1]}`) })).toBeFocused();
    }
    await expect(status).toContainText("20 minutes left");
    await expect(t.getByRole("radio", { name: /^Fit a latch/ })).toBeDisabled();
    await shot("studio-2-no-time");
    await t.getByRole("radio", { name: /^Pin up a note/ }).press("Space");
    await press("Go away for a week");
    await expect(t.getByRole("heading", { name: "The kiln was opened too soon" })).toBeFocused();
    await expect(status).toContainText("12 of 20 good");
    await shot("studio-3-kiln");
    await clean(page);

    await press("Try another week");
    await week(["Pin up", "Cut a", "Pin up", "Fit a latch"], "studio-4-latch");
    await expect(t.getByRole("heading", { name: "18 good pots, and two students to call" })).toBeFocused();
    await shot("studio-5-good");
    await press("Try another week");
    await week(["Set up", "Pin up", "Pin up", "Fit a latch"]);
    await expect(t.getByRole("heading", { name: "18 good pots, and two plates to make again" })).toBeFocused();
    await clean(page);
  });

  test(`first try: mark everything, then the three guesses (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Find the three guesses");
    const status = t.getByRole("status");
    const boxes = t.getByRole("checkbox");
    const check = () => t.getByRole("button", { name: "Compare with the team" }).press("Enter");
    await shot("firsttry-1-start");
    for (const box of await boxes.all()) await box.press("Space");
    await check();
    await expect(status).toBeFocused();
    await expect(status).toContainText("3 of 3 found. You also marked 5 steps");
    await shot("firsttry-2-all");
    for (const i of [0, 1, 3, 4, 7]) await boxes.nth(i).press("Space");
    await check();
    await expect(status).toContainText("You found all three");
    await expect(t.getByText("A verify command:")).toBeVisible();
    await shot("firsttry-3-found");
    await clean(page);
  });
}
