import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// L1.1's toy, "Redraw the work", by keyboard, on a phone and a desktop: spread thin, the best demo, unfinished, and both good endings.
const SHOTS = process.env.SHOT_DIR;
const LESSON = "/m/l1-leading-adoption/01-where-ai-should-change-the-work";
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  await page.waitForTimeout(1000); // the lines have finished moving
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`redraw: four bad plans and two good ones (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(LESSON);
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Redraw the work", exact: true });
    const status = t.getByRole("status");
    const press = (name: string) => t.getByRole("button", { name, exact: true }).press("Enter");
    const shot = async (n: string) => {
      if (!SHOTS) return;
      await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" });
      await page.waitForTimeout(1300);
      await t.screenshot({ path: `${SHOTS}/${width}-redraw-${n}.png` });
    };
    async function give(job: string, months: number) {
      const row = t.getByRole("button", { name: new RegExp(`^${job}`) });
      if ((await row.getAttribute("aria-expanded")) === "false") await row.press("Enter");
      await t.getByRole("radiogroup", { name: `Months for ${job.toLowerCase()}` }).getByRole("radio", { name: String(months), exact: true }).press("Space");
    }
    async function june(title: string, waiting: number) {
      await press("Go to June");
      await expect(t.getByRole("heading", { name: "June", exact: true })).toBeFocused();
      await expect(t.getByRole("heading", { name: title })).toBeVisible();
      await expect(status).toContainText(`${waiting} pupils are waiting`);
    }

    await shot("1-start");
    for (const job of ["Phone calls", "Repairs", "Invoices", "Damage charges", "Board report"]) await give(job, 1);
    await expect(status).toContainText("5 of 5 months");
    await june("Your team is faster, and the pupils are still waiting", 110);
    await shot("2-spread");
    await clean(page);

    await press("Change the plan");
    await expect(t.getByRole("heading", { name: "January", exact: true })).toBeFocused();
    await give("Phone calls", 3); // one too many
    await expect(status).toContainText("That's 7 months, and you have 5.");
    await expect(t.getByRole("button", { name: "Go to June" })).toBeDisabled();
    for (const job of ["Repairs", "Invoices", "Damage charges"]) await give(job, 0);
    await june("You changed work that nobody was waiting for", 120);
    await press("Start over");

    await give("Repairs", 2);
    await give("Photos of instruments", 3);
    await june("The work isn't finished", 70);
    await shot("3-half");
    await press("Start over");

    await give("Repairs", 3);
    await expect(t.getByRole("list", { name: "Steps in repairs" })).toContainText("Gone");
    await shot("4-repairs-open");
    await clean(page);
    await give("Invoices", 1);
    await june("Repairs come back in five days", 50);
    await expect(t).toContainText("You did nothing here.");
    await shot("5-quick");
    await clean(page);
    await press("Start over");

    await give("Photos of instruments", 3);
    await june("Half of the breakdowns never happen", 60);
    await shot("6-early");
  });
}
