import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// E2.1's "Send the tickets down", by keyboard, on a phone and a desktop: just fix it, everything careful, two good weeks and one that was luck.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

const SAY = "Write what you want", PLAN = "Read the agent's plan", COPY = "Give the agent its own copy", SHOW = "Look at proof";

for (const width of [1280, 390]) {
  test(`flume: wrong, slow, lucky and good weeks (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/e2-team-workflows-that-work/01-same-ticket-twice");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Send the tickets down", exact: true });
    const status = t.getByRole("status");
    const step = (slide: "quick" | "careful", name: string) => t.getByRole("group", { name: `Steps on the ${slide} slide` }).getByRole("button", { name }).press("Enter");
    const send = () => t.getByRole("button", { name: "Send them down" }).press("Enter");
    const careful = (ticket: string) => t.getByRole("radiogroup", { name: ticket }).getByRole("radio", { name: "Careful" }).press("Space");
    const ended = (title: string) => expect(status.getByRole("heading", { name: title })).toBeVisible({ timeout: 10_000 });
    const shot = async (n: string) => {
      if (!SHOTS) return;
      await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" });
      await t.screenshot({ path: `${SHOTS}/${width}-flume-${n}.png` });
    };

    if (SHOTS) {
      await t.scrollIntoViewIfNeeded();
      await page.waitForTimeout(1300);
    }
    await shot("1-start");
    await send();
    if (SHOTS) {
      await page.waitForTimeout(1900);
      await shot("2-moving");
    }
    await ended("Visitors found the mistakes");
    await expect(status).toContainText("putting 4 of them right");
    await shot("3-just-fix-it");
    await clean(page);

    // Every step on one slide, and every ticket on it.
    for (const s of [SAY, PLAN, COPY, SHOW]) await step("quick", s);
    await expect(t).toContainText("108 min of your team's hour");
    await send();
    await ended("Everything is right, and the hour is gone");
    await shot("4-all-steps");

    await step("quick", SAY);
    await step("quick", PLAN);
    await step("careful", PLAN);
    await step("careful", COPY);
    await step("careful", SHOW);
    await careful("The kids' price should go up to 13.");
    await careful("The app says ten minutes and people wait an hour. Fix the wait times.");
    await send();
    await ended("A good week");
    await expect(status).toContainText("54 minutes, but two plans had the wrong idea");
    await shot("5-good");
    await clean(page);

    await t.getByRole("button", { name: "Try next week's tickets" }).press("Enter");
    await send();
    await ended("Visitors found the mistakes"); // the same slides, but nobody has read the new tickets
    await careful("Some families get two emails for one booking. Stop the second one.");
    await careful("Friday's concert has moved back an hour. Change the app.");
    await step("careful", SAY);
    await send();
    await ended("A good week");
    await expect(status).toContainText("60 minutes, and visitors hardly had to wait");

    await careful("Let people cancel a cabana in the app.");
    await step("careful", SAY);
    await step("quick", SHOW);
    await send();
    await ended("Nothing went wrong this week");
    await shot("6-lucky");
  });

  test(`the figure in E2.1 (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/e2-team-workflows-that-work/01-same-ticket-twice");
    const f = page.locator("figure").filter({ hasText: "Both fixes stopped the night texts" });
    await expect(f).toBeVisible();
    if (SHOTS) await f.screenshot({ path: `${SHOTS}/${width}-figure.png` });
  });
}
