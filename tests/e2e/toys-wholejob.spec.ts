import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Four jobs, and your own work to do" (U4.3): tiny steps run over, one big handover guesses, and a plan for each job wins. By keyboard.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`whole job: tiny steps, a guess, then a plan for each job (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u4-build-with-ai/03-hand-over-the-whole-job");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Four jobs, and your own work to do", exact: true });
    const head = t.getByRole("heading", { level: 4 });
    const status = t.getByRole("status");
    const press = (name: string | RegExp) => t.getByRole("button", { name }).press("Enter");
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(400); await t.screenshot({ path: `${SHOTS}/wholejob-${width}-${n}.png` }); } };
    const runOn = async (times: number) => {
      for (let i = 0; i < times; i++) {
        await expect(head).toBeFocused();
        await press(/^(Leave it to work|Carry on|Next|See how it went|Whoever booked first)$/);
      }
      await expect(head).toBeFocused();
    };
    /** Takes out every stop, then puts in the ones named. */
    const plan = async (stops: string[] = []) => {
      const on = t.getByRole("button", { name: /^Come back to me after/, pressed: true });
      while (await on.count()) await on.first().press("Enter");
      for (const s of stops) await press(`Come back to me after “${s}”`);
    };

    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    await t.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700); // the step fades in
    await shot("plan");
    await clean(page);
    // The first plan comes back after every part.
    await press("Hand it over");
    await runOn(1);
    await shot("stop");
    await clean(page);
    await runOn(5);
    await expect(head).toContainText("you came back 4 times");
    await expect(status).toContainText("1 hour 20 minutes");
    await shot("tiny");
    await clean(page);
    await press("Plan this job again");
    await plan();
    await press("Hand it over");
    await runOn(2);
    await expect(head).toContainText("got four hours back");

    // One big handover with a question nobody settled.
    await press(/^Next: The studio/);
    await plan();
    await shot("studio");
    await press("Hand it over");
    await runOn(3);
    await expect(head).toContainText("The agent had to guess");
    await shot("guess");
    await press("Plan this job again");
    await t.getByRole("checkbox", { name: /ask me its questions/ }).press("Space");
    await press("Hand it over");
    await runOn(1);
    await shot("question");
    await runOn(2);
    await expect(head).toContainText("One question from it");
    await expect(t.getByText("Whoever booked first gets the studio")).toBeVisible();

    // The emails go out before anyone has read them.
    await press(/^Next: The timetable/);
    await plan();
    await press("Hand it over");
    await runOn(3);
    await expect(head).toContainText("Nine teachers got the wrong room");
    await shot("sent");
    await clean(page);
    await press("Plan this job again");
    await plan(["Compare with the timetable"]);
    await press("Hand it over");
    await runOn(2);
    await expect(head).toContainText("the one moment that mattered");

    await press(/^Next: The letter/);
    await plan();
    await press("Hand it over");
    await runOn(3);
    await expect(status).toContainText("That's over");
    await press("Plan this job again");
    await press("Do it myself");
    await runOn(1);
    await expect(t.getByText("All four are done, in 1 hour 30 minutes of your time.")).toBeVisible();
    await shot("won");
    await clean(page);
  });
}
