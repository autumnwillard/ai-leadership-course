import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "What do you save for next week?" (U2.5): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`keepers: the page shows which notes to change (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u2-your-work-with-agents/05-package-it");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "What do you save for next week?", exact: true });
    const note = (said: string) => t.getByRole("group", { name: new RegExp(said) });
    const status = t.getByRole("status");
    const shot = async (n: string) => { if (SHOTS) { await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden!important}" }); await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/keepers-${width}-${n}.png` }); } };

    // Save everything as it was said, under a vague description.
    await shot("start");
    await expect(t.getByRole("button", { name: "Ask the agent" })).toBeDisabled();
    for (const said of ["four headings", "Ben's on vacation", "milk comes", "cleaning the oven", "lemon cake", "phone numbers"]) await note(said).getByRole("radio").first().press("Space");
    await t.getByRole("button", { name: "Ask the agent" }).press("Enter");
    await expect(status).toContainText("never opened your notes");
    await shot("unopened");

    // A description that names the job gets them opened. Now the notes themselves are the problem.
    await t.getByRole("radio", { name: "Notes for the café" }).press("ArrowUp"); // wraps to the last one
    await expect(t.getByRole("radio", { name: "How to write the weekly staff page" })).toBeChecked();
    await t.getByRole("button", { name: "Ask again" }).press("Enter");
    await expect(status).toContainText("4 things went wrong");
    await shot("lost");
    await clean(page);

    // From each problem back to its note, and change it there.
    const fix = async (line: RegExp, key: string, times: number) => {
      await t.getByRole("button", { name: line }).press("Enter");
      await expect(t.locator("input:focus")).toBeChecked();
      for (let i = 0; i < times; i++) await page.keyboard.press(key);
    };
    await fix(/Early: Ana/, "ArrowDown", 2);
    await fix(/Flour/, "ArrowDown", 1);
    await fix(/Pesto/, "ArrowDown", 1);
    await fix(/Nothing about the oven/, "ArrowDown", 2);
    await expect(status).toContainText("You've changed something.");
    await t.getByRole("button", { name: "Ask again" }).press("Enter");
    await expect(status).toContainText("Nothing to correct.");
    await expect(t.getByText("These notes will still work next week.")).toBeVisible();
    await shot("won");
    await clean(page);
  });
}
