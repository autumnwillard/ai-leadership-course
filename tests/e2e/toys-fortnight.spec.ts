import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// E2.3's two toys, by keyboard, on a phone and a desktop: "Plan the two weeks" (clashes, a lucky plan, two good ones) and "Give one sentence to six agents".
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
  await page.goto("/m/e2-team-workflows-that-work/03-task-fit-at-team-scale");
  await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
  const t = page.getByRole("region", { name, exact: true });
  const shot = async (n: string) => {
    if (!SHOTS) return;
    await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" });
    await t.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    await t.screenshot({ path: `${SHOTS}/${width}-${n}.png` });
  };
  return { t, shot };
}

for (const width of [1280, 390]) {
  test(`fortnight: everything at once, a lucky plan, and two good ones (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Plan the two weeks");
    const status = t.getByRole("status");
    const plan = async (jobs: [string, number, "both"?][]) => {
      await t.getByRole("button", { name: "Clear the board" }).press("Enter");
      for (const [name, day, who] of jobs) {
        const card = t.getByRole("button", { name: new RegExp(`^${name}`) });
        await card.press("Enter");
        await expect(card).toHaveAttribute("aria-pressed", "true");
        if (who) await t.getByRole("radio", { name: "Agent and a person" }).press("Space");
        const start = t.getByRole("group", { name: `Start ${name} on` }).getByRole("button").nth((day - 1) / 2);
        await start.press("Enter");
        await expect(start).toHaveAttribute("aria-pressed", "true");
      }
    };
    const end = async () => {
      await t.getByRole("button", { name: /^Run/ }).press("Enter");
      await t.getByRole("button", { name: "Skip to the end" }).press("Enter");
    };

    await shot("fortnight-1-start");
    await t.getByRole("button", { name: "Run the two weeks" }).press("Enter");
    if (SHOTS) {
      await page.waitForTimeout(6000);
      await t.screenshot({ path: `${SHOTS}/${width}-fortnight-2-running.png` });
    }
    await t.getByRole("button", { name: "Skip to the end" }).press("Enter");
    await expect(t.getByRole("heading", { name: "The jobs got in each other's way" })).toBeVisible();
    await expect(status).toContainText("You answered 0 of the 21");
    await shot("fortnight-3-clash");
    await clean(page);

    await plan([["One ride record", 1, "both"], ["Ask about returns", 1], ["Easier returns", 3], ["Ride receipts", 3], ["Night map", 5], ["Station photos", 7], ["Battery alerts", 3], ["Spanish texts", 5]]);
    await end();
    await expect(t.getByRole("heading", { name: "It worked this time, with some luck" })).toBeVisible();
    await expect(status).toContainText("If the bikes had stopped unlocking on day 7, it would have been 20");
    await shot("fortnight-4-lucky");

    await plan([["One ride record", 1, "both"], ["Ask about returns", 1], ["Easier returns", 3], ["Group rides", 3, "both"], ["Ride receipts", 7], ["Station photos", 7], ["Spanish texts", 3]]);
    await shot("fortnight-5-planned");
    await end();
    await expect(t.getByRole("heading", { name: "It worked, and some easy requests are still waiting" })).toBeVisible();
    await shot("fortnight-6-deep");
    await clean(page);

    await plan([["One ride record", 1, "both"], ["Ask about returns", 1], ["Easier returns", 3], ["Ride receipts", 3], ["Night map", 3], ["Station photos", 5], ["Battery alerts", 3], ["Spanish texts", 5]]);
    await t.getByRole("button", { name: /^Run/ }).press("Enter"); // to its own end
    await expect(t.getByRole("heading", { name: "It worked, and the two big questions are still open" })).toBeVisible({ timeout: 20_000 });
    await expect(status).toContainText("Pause a ride and Group rides are still on the list");
    await shot("fortnight-7-broad");
  });

  test(`sixways: a polite answer, then the right two questions (${width}px)`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const { t, shot } = await open(page, width, "Give one sentence to six agents");
    const status = t.getByRole("status");
    const ask = (name: RegExp) => t.getByRole("button", { name });
    await expect(status).toContainText("six different things");
    await ask(/^Would a bigger/).press("Enter");
    await expect(status).toContainText("it's your own idea");
    await shot("sixways-1-polite");
    await ask(/^Would a bigger/).press("Enter");
    await ask(/^What happened/).press("Enter");
    await expect(status).toContainText("You have one question left");
    await ask(/^Can I watch/).press("Enter");
    await expect(ask(/^How urgent/)).toBeDisabled();
    await expect(status).toContainText("An agent could do this job alone now");
    await shot("sixways-2-ready");
    await clean(page);
  });
}
