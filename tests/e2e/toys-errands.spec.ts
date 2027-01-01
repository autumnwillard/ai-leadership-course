import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Get ready in fifteen minutes" (U3.6): lose by keeping everything, by sending only new subagents and by sending only forks, then win, with the keyboard.
const SHOTS = process.env.SHOT_DIR;
const LESSON = "/m/u3-scaling-yourself/06-when-to-use-a-subagent";
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`errands: each job needs the right place (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(LESSON);
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Get ready in fifteen minutes", exact: true });
    const main = t.locator(".toy-row button");
    const status = t.getByRole("status");
    const job = (name: string) => t.getByRole("radiogroup", { name: new RegExp(name) });
    const shot = async (n: string) => {
      if (!SHOTS) return;
      await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
      await page.waitForTimeout(1100);
      await t.screenshot({ path: `${SHOTS}/errands-${width}-${n}.png` });
    };
    /** Moves a job with the arrow keys. */
    const put = async (name: string, where: string) => {
      const radios = job(name).getByRole("radio");
      await job(name).getByRole("radio", { checked: true }).focus();
      while (!(await job(name).getByRole("radio", { name: where, exact: true }).isChecked())) await page.keyboard.press("ArrowRight");
      await expect(radios).toHaveCount(3);
    };
    const NAMES = ["Sam's invite", "Support tickets", "Ten clinics", "Your opening", "Other apps", "A last check"];
    /** Starts the clock, then skips to the end. */
    const run = async () => {
      await main.press("Enter");
      await expect(main).toHaveText("Skip to the end");
      await page.keyboard.press("Enter");
      await expect(main).toBeFocused();
    };

    // Nothing sent: still reading at noon.
    await run();
    await expect(status).toContainText("2 of the 6 jobs were done properly by noon.");
    await expect(status).toContainText("still reading the call notes");
    await shot("kept-all");

    await page.keyboard.press("Enter"); // change the plan
    await shot("plan");
    for (const n of NAMES) await put(n, "New subagent");
    await run();
    await expect(status).toContainText("3 of the 6 jobs");
    await expect(status).toContainText("more than one location");
    await shot("sent-all");
    await clean(page);

    await page.keyboard.press("Enter");
    for (const n of NAMES) await put(n, "Fork");
    await run();
    await expect(status).toContainText("4 of the 6 jobs");
    await expect(status).toContainText("A fork has heard the same conversation");
    await shot("forked-all");

    // The right places, except that one fork carries a conversation it doesn't need.
    await page.keyboard.press("Enter");
    for (const n of ["Sam's invite", "Your opening"]) await put(n, "Here");
    for (const n of ["Support tickets", "A last check"]) await put(n, "New subagent");
    await run();
    await expect(status).toContainText("One fork did a job that didn't need your conversation (Other apps)");
    await page.keyboard.press("Enter");
    await put("Other apps", "New subagent");
    await main.press("Enter"); // this time, watch it to the end
    if (SHOTS) {
      await page.waitForTimeout(3000);
      await t.screenshot({ path: `${SHOTS}/errands-${width}-mid.png` });
    }
    await expect(status).toContainText("All six were done by 11:56.", { timeout: 15_000 });
    await expect(status).not.toContainText("spent less");
    await shot("won");
    await clean(page);
  });
}

test("errands: with motion off, it's over at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(LESSON);
  await page.waitForLoadState("networkidle");
  const t = page.getByRole("region", { name: "Get ready in fifteen minutes", exact: true });
  await t.getByRole("button", { name: "Start the clock" }).click();
  await expect(t.getByRole("status")).toContainText("by noon.");
});
