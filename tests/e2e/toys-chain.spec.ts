import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// J3.1's two toys, by keyboard, on a phone and a desktop: "Take the machine apart" (all AI, all program, all Ilse, two good mornings) and "Price one order twenty times".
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
  await page.goto("/m/j3-should-this-be-ai-judging-proposals/01-ai-not-ai-ai-human");
  await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
  const t = page.getByRole("region", { name, exact: true });
  const shot = async (n: string) => {
    if (!SHOTS) return;
    await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" });
    await t.scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);
    await t.screenshot({ path: `${SHOTS}/${width}-${n}.png` });
  };
  return { t, shot };
}

for (const width of [1280, 390]) {
  test(`chain: three bad mornings and two good ones (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Take the machine apart");
    const status = t.getByRole("status");
    const give = (step: string, who: string) => t.getByRole("group", { name: `${step}: who does it?` }).getByRole("radio", { name: who, exact: true }).press("Space");
    const all = async (who: string) => {
      for (const step of ["Read the order", "Add it up", "Spot the odd ones", "Answer the odd ones"]) await give(step, who);
    };
    const drop = async () => {
      await t.getByRole("button", { name: "Drop the orders in" }).press("Enter");
      await t.getByRole("button", { name: "Skip to the end" }).press("Enter");
    };

    await shot("chain-1-start");
    await t.getByRole("button", { name: "Drop the orders in" }).press("Enter");
    if (SHOTS) {
      await page.waitForTimeout(3600);
      await t.screenshot({ path: `${SHOTS}/${width}-chain-2-running.png` });
    }
    await expect(t.getByRole("heading", { name: "Every order got an answer, and too many were wrong" })).toBeVisible({ timeout: 15_000 });
    await expect(status).toContainText("11 went wrong, and 6 of those are totals");
    await t.getByRole("radio", { name: /5 kg cheddar, 6 goats/ }).press("Space");
    await expect(t.getByText("It forgot the discount")).toBeVisible();
    await shot("chain-3-all-ai");
    await clean(page);

    await all("Program");
    await drop();
    await expect(t.getByRole("heading", { name: "Most customers were told to use the form" })).toBeVisible();
    await shot("chain-4-all-program");

    await all("Ilse");
    await drop();
    await expect(t.getByRole("heading", { name: "The van left while orders were still waiting" })).toBeVisible();
    await shot("chain-5-all-ilse");

    await give("Read the order", "AI");
    await give("Add it up", "Program");
    await give("Spot the odd ones", "Program");
    await drop();
    await expect(t.getByRole("heading", { name: "A good morning: a program watches the numbers" })).toBeVisible();
    await shot("chain-6-numbers");
    await clean(page);

    await give("Spot the odd ones", "AI");
    await drop();
    await expect(t.getByRole("heading", { name: "A good morning: AI watches the words" })).toBeVisible();
    await expect(status).toContainText("30 minutes");
    await shot("chain-7-words");
  });

  test(`twenty: find the rule, and it's right every time (${width}px)`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const { t, shot } = await open(page, width, "Price one order twenty times");
    const status = t.getByRole("status");
    const program = t.getByRole("region", { name: "A program that AI wrote once" });
    await t.getByRole("button", { name: "Price it 20 times" }).press("Enter");
    await expect(program).toContainText("0 of 20 right");
    await shot("twenty-1-wrong");
    await program.getByRole("button", { name: /Add \$8/ }).press("Enter");
    await expect(status).toContainText("matches the price list");
    await program.getByRole("button", { name: /more than \$180/ }).press("Enter");
    await expect(status).toContainText("Found it");
    await t.getByRole("checkbox", { name: /Be careful/ }).press("Space");
    await t.getByRole("button", { name: "Price it 20 times again" }).press("Enter");
    await expect(program).toContainText("20 of 20 right");
    await expect(t.getByRole("region", { name: "Ask AI every time" })).toContainText("19 of 20 right");
    await shot("twenty-2-right");
    await clean(page);
  });
}
