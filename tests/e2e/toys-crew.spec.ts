import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// L1.4's two toys, by keyboard, on a phone and a desktop: "Run the morning" (copied mistake, clash, too much money, two good mornings) and "Share out the release".
const SHOTS = process.env.SHOT_DIR;
const LESSON = "/m/l1-leading-adoption/04-agents-that-run-agents";
test.describe.configure({ timeout: 180_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

async function open(page: Page, width: number, name: string) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(LESSON);
  await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
  const t = page.getByRole("region", { name, exact: true });
  const shot = async (n: string, wait = 700) => {
    if (!SHOTS) return;
    await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" });
    await t.scrollIntoViewIfNeeded();
    await page.waitForTimeout(wait);
    await t.screenshot({ path: `${SHOTS}/${width}-${n}.png` });
  };
  return { t, shot };
}

for (const width of [1280, 390]) {
  test(`crew: the lead's mistake, a crew that doesn't fit, and good mornings (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Run the morning");
    const status = t.getByRole("status");
    const pick = (name: string | RegExp) => t.getByRole("radio", { name }).press("Space");
    const run = async () => {
      await t.getByRole("button", { name: /Run (this job|it again)/ }).press("Enter");
      await expect(status).toContainText("What happened:", { timeout: 15_000 });
    };
    await shot("crew-1-start");

    // Leave everything as it is, and add the check that only looks at the instructions.
    await pick(/compares it with the lead's instructions/);
    await t.getByRole("button", { name: "Run this job" }).press("Enter");
    if (SHOTS) {
      await page.waitForTimeout(1500);
      await shot("crew-2-moving", 0);
    }
    await expect(status).toContainText("all 12 match the instructions", { timeout: 15_000 });
    await expect(status).toContainText("Every agent copied it");
    await expect(t.getByText("12 with the lead's mistake")).toBeVisible();
    await expect(t.getByRole("radio", { name: /Compare prices/ })).toHaveAccessibleName(/12 of 12 wrong, \$12/);
    await shot("crew-3-copied");

    await pick(/^Sort 12,000 tickets/);
    await pick(/^One agent/);
    await run();
    await expect(status).toContainText("sorted 7,000 of the 12,000");
    await pick(/^Change the app/);
    await run();
    await expect(status).toContainText("The reminder still tells them 10:00");
    await expect(t.getByRole("heading", { name: "Not everything was ready for Gwen" })).toBeVisible();
    await shot("crew-4-bad");
    await clean(page);

    // Your one look goes to the prices, the tickets get a checker, and one agent does the app.
    await pick(/^One agent/);
    await run();
    await pick(/^Sort 12,000 tickets/);
    await pick(/A lead and 4 agents/);
    await pick("You read the first result");
    await run();
    await pick(/^Compare prices/);
    await pick("You read the first result");
    await expect(t.getByText("nobody looks at “Sort 12,000 tickets” now")).toBeVisible();
    await pick(/^Nobody checks/);
    await run();
    await expect(t.getByText("You stopped this")).toBeVisible();
    await pick(/^Sort 12,000 tickets/);
    await pick(/goes back to some tickets/);
    await run();
    await expect(status).toContainText("$5 to do it again");
    await expect(t.getByRole("heading", { name: "Three good results, and money left over" })).toBeVisible();
    await expect(status).toContainText("You spent $34");
    await shot("crew-5-good");
    await clean(page);

    // Without your look, the prices are done twice as well.
    await pick(/^Compare prices/);
    await pick("Nobody looks");
    await pick(/goes back to some quotes/);
    await run();
    await expect(t.getByRole("heading", { name: "Three good results, and two of them were done twice" })).toBeVisible();
    await expect(status).toContainText("It cost $49");
    await pick(/A lead and 12/);
    await run();
    await expect(t.getByRole("heading", { name: "Good work, but you've spent too much" })).toBeVisible();
    await shot("crew-6-over");
  });

  test(`cut: share out nine tasks (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Share out the release");
    const status = t.getByRole("status");
    const press = async (row: string, task: string, times: number) => {
      for (let i = 0; i < times; i++) await t.getByRole("group", { name: row }).getByRole("button", { name: task }).press("Enter");
    };
    await expect(status).toContainText("9 hours with 3 agents, 6 questions");
    await shot("cut-1-start");
    await press("Waitlist texts", "Test it", 2);
    await press("Waitlist texts", "Write the help page", 1);
    await press("Reminder texts", "Build it", 1);
    await press("Reminder texts", "Write the help page", 2);
    await press("Yearly report", "Build it", 2);
    await press("Yearly report", "Test it", 1);
    await expect(status).toContainText("4 hours with 3 agents, 1 question");
    await expect(status).toContainText("This is the quickest split");
    await shot("cut-2-quick");
    for (const task of ["Build it", "Test it", "Write the help page"]) await press("Reminder texts", task, 2);
    await expect(status).toContainText("6 hours with 2 agents, no questions");
    await shot("cut-3-apart");
    await clean(page);
    await t.getByRole("button", { name: "Start over" }).press("Enter");
    await expect(status).toContainText("9 hours");
  });
}
