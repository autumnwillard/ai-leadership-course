import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Plan a morning's work" (U3.6): lose by keeping everything, lose by sending everything, then win, with the keyboard.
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
  test(`errands: only sending the long reads works (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(LESSON);
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Plan a morning's work", exact: true });
    const main = t.locator(".toy-row button");
    const status = t.getByRole("status");
    const job = (name: string) => t.getByRole("radiogroup", { name: new RegExp(name) });
    const shot = async (n: string) => {
      if (!SHOTS) return;
      await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
      await page.waitForTimeout(1100);
      await t.screenshot({ path: `${SHOTS}/errands-${width}-${n}.png` });
    };
    const send = async (name: string) => {
      await job(name).getByRole("radio", { checked: true }).focus();
      await page.keyboard.press("ArrowRight");
      await expect(job(name).getByRole("radio", { name: "Send a subagent" })).toBeChecked();
    };
    /** Starts the morning, then skips to the end. */
    const run = async () => {
      await main.press("Enter");
      await expect(main).toHaveText("Skip to the end");
      await page.keyboard.press("Enter");
      await expect(main).toBeFocused();
    };

    // Nothing sent: still reading at noon.
    await run();
    await expect(status).toContainText("3 of the 6 jobs were done properly by noon.");
    await expect(status).toContainText("still reading the call notes");
    await shot("kept-all");

    await page.keyboard.press("Enter"); // change the plan
    for (const n of ["Support tickets", "Call notes", "Other apps", "Sam's invite", "The plan", "Your opening"]) await send(n);
    await run();
    await expect(status).toContainText("3 of the 6 jobs");
    await expect(status).toContainText("wrote a plan for every clinic");
    await shot("sent-all");
    await clean(page);

    await page.keyboard.press("Enter");
    for (const n of ["Sam's invite", "The plan", "Your opening"]) {
      await job(n).getByRole("radio", { checked: true }).focus();
      await page.keyboard.press("ArrowLeft");
    }
    await main.press("Enter"); // this time, watch it to the end
    if (SHOTS) {
      await page.waitForTimeout(3000);
      await t.screenshot({ path: `${SHOTS}/errands-${width}-mid.png` });
      await expect(t.getByText("Done at 11:20")).toBeVisible();
      await page.waitForTimeout(450);
      await t.screenshot({ path: `${SHOTS}/errands-${width}-fly.png` });
    }
    await expect(status).toContainText("All six were done by 11:30.", { timeout: 15_000 });
    await shot("won");
    await clean(page);
  });
}

test("errands: with motion off, the morning is over at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(LESSON);
  await page.waitForLoadState("networkidle");
  const t = page.getByRole("region", { name: "Plan a morning's work", exact: true });
  await t.getByRole("button", { name: "Start the morning" }).click();
  await expect(t.getByRole("status")).toContainText("by noon.");
});
