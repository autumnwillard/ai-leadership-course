import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// L1.5's two toys, by keyboard, on a phone and a desktop: "Build the line" (harm, reading everything, over budget, two good months) and "Hang two gauges on the wall".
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
  await page.goto("/m/l1-leading-adoption/05-design-an-ai-factory");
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
  test(`factory: harm, a pile, and two good months (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Build the line");
    const status = t.getByRole("status");
    const put = async (name: string, where: string) => {
      const b = t.getByRole("region", { name: `The line for ${where}` }).getByRole("button", { name: new RegExp(`^${name}\\b`) });
      const was = await b.getAttribute("aria-pressed");
      await b.press("Enter");
      await expect(b).toHaveAttribute("aria-pressed", was === "true" ? "false" : "true");
    };
    const agents = (n: number) => t.getByRole("radio", { name: String(n), exact: true }).press("Space");
    const month = async () => {
      await t.getByRole("button", { name: /^Run/ }).press("Enter");
      await t.getByRole("button", { name: "Skip to the end" }).press("Enter");
    };

    await shot("factory-1-start");
    await t.getByRole("button", { name: "Run the month" }).press("Enter");
    if (SHOTS) {
      await expect(t.getByText("Day 9 of 20")).toBeVisible({ timeout: 15_000 });
      await t.screenshot({ path: `${SHOTS}/${width}-factory-2-running.png` });
    }
    await t.getByRole("button", { name: "Skip to the end" }).press("Enter");
    await expect(t.getByRole("heading", { name: "A bad booking change got out" })).toBeVisible();
    await shot("factory-3-harm");
    await clean(page);

    await agents(5);
    await put("Read", "everything");
    await month();
    await expect(t.getByRole("heading", { name: "Too little came out" })).toBeVisible();
    await expect(status).toContainText("More agents would only make the pile bigger");
    await shot("factory-4-pile");

    await put("Read", "everything");
    await t.getByRole("checkbox", { name: /Sort what comes in/ }).press("Space");
    await t.getByRole("checkbox", { name: /Watch after release/ }).press("Space");
    await put("Read", "bookings");
    await put("Tests", "bookings");
    await expect(t.getByText("too much")).toBeVisible();
    await expect(t.getByRole("button", { name: "Run the month" })).toBeDisabled();
    await agents(3);
    await put("Tests", "screens");
    await month();
    await expect(t.getByRole("heading", { name: "A good month: you read what matters" })).toBeVisible();
    await shot("factory-5-read");
    await clean(page);

    await put("Tests", "screens");
    await put("Read", "bookings");
    await put("Plan", "bookings");
    await put("Review", "bookings");
    await agents(4);
    if (width === 1280) {
      await t.getByRole("button", { name: "Run the month" }).press("Enter");
      if (SHOTS) {
        await expect(t.getByText("Day 12 of 20")).toBeVisible({ timeout: 15_000 });
        await t.screenshot({ path: `${SHOTS}/${width}-factory-6-running.png` });
      }
    } else await month(); // let the desktop one run to its own end
    await expect(t.getByRole("heading", { name: "A good month: you decided early" })).toBeVisible({ timeout: 20_000 });
    await expect(status).toContainText("nobody has read those booking changes");
    await shot("factory-7-plan");
  });

  test(`drift: two gauges that miss it, two that don't (${width}px)`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const { t, shot } = await open(page, width, "Hang two gauges on the wall");
    const status = t.getByRole("status");
    const box = (name: RegExp) => t.getByRole("checkbox", { name });
    await expect(t.getByRole("button", { name: "Run ten weeks" })).toBeDisabled();
    await box(/^Tests passed/).press("Space");
    await box(/^Changes shipped/).press("Space");
    await expect(box(/^Taken back/)).toBeDisabled();
    await shot("drift-1-chosen");
    await t.getByRole("button", { name: "Run ten weeks" }).press("Enter");
    await expect(status).toContainText("looked fine for all ten weeks");
    await shot("drift-2-missed");
    await box(/^Tests passed/).press("Space");
    await box(/^Five read on Friday/).press("Space");
    await t.getByRole("button", { name: "Run ten weeks" }).press("Enter");
    await expect(status).toContainText("clear by week 6");
    await shot("drift-3-noticed");
    await clean(page);
  });
}
