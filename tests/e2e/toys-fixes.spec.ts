import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Fix four wrong answers" (J1.2): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`fixes: a fix can be right today and wrong next month (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/j1-concepts-that-drive-decisions/02-the-four-levers");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Fix four wrong answers", exact: true });
    const status = t.getByRole("status");
    const press = (name: string | RegExp) => t.getByRole("button", { name }).press("Enter");
    const look = () => press("See what it was given");
    const next = () => press("Go to the next answer");
    const shot = async (n: string) => { if (SHOTS) { const bars = await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" }); await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/fixes-${width}-${n}.png` }); await bars.evaluate((el) => (el as HTMLElement).remove()); } };

    // Cheap fixes: three look right today, and two of those are wrong a month later.
    await look();
    await expect(t.getByRole("heading", { name: "What it had when it answered" })).toBeFocused();
    await press(/^Add a line/);
    await expect(status).toContainText("It's right");
    await expect(status).toBeInViewport();
    await shot("today");
    await next();
    await expect(t.getByRole("heading", { name: "The reminders" })).toBeFocused();
    await look();
    await press(/^Fix the pages/);
    await expect(status).toContainText("doesn't help");
    await shot("no-help");
    await press(/^Let it open/);
    await expect(status).toContainText("your card expired");
    await next();
    await look();
    await press(/^Add a line/);
    await next();
    await look();
    await expect(t.getByRole("button", { name: /^Train it/ })).toBeDisabled(); // 8 days left
    await press(/^Add a line/);
    await press("Skip to next month");
    await expect(status).toContainText("2 of the 4 answers are right");
    await expect(t.getByText("Right last month, wrong now")).toHaveCount(2);
    await shot("lost");
    await clean(page);

    await press("Go back and try again");
    await expect(t.getByRole("heading", { name: "The price" })).toBeFocused();
    await expect(t.getByText("22 days")).toBeVisible();
    for (const [i, fix] of [/^Fix the pages/, /^Let it open/, /^Add a line/, /^Fix the pages/].entries()) {
      if (i) await next();
      await press(fix);
      await expect(status).toContainText("It's right");
    }
    await shot("ready");
    await press("Skip to next month");
    await expect(status).toContainText("4 of the 4 answers are right");
    await expect(t.getByText("Still right", { exact: true })).toHaveCount(4);
    await shot("won");
    await clean(page);
  });
}
