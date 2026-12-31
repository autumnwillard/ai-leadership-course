import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// J3.4's two toys, by keyboard, on a phone and a desktop: "Two years with what you chose" and "Choose, try it for a week, choose again".
const SHOTS = process.env.SHOT_DIR;
const LESSON = "/m/j3-should-this-be-ai-judging-proposals/05-build-compose-or-buy";
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  await page.waitForTimeout(600);
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

async function open(page: Page, width: number, name: string) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(LESSON);
  await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
  const t = page.getByRole("region", { name, exact: true });
  const shot = async (n: string) => {
    if (!SHOTS) return;
    await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" });
    await t.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    await t.screenshot({ path: `${SHOTS}/${width}-${n}.png` });
  };
  return { t, shot, press: (n: string) => t.getByRole("button", { name: n }).press("Enter") };
}

for (const width of [1280, 390]) {
  test(`roots: build everything, then fit the choice to the need (${width}px)`, async ({ page }) => {
    const { t, shot, press } = await open(page, width, "Two years with what you chose");
    const status = t.getByRole("status");
    const pick = (need: string, way: string) => t.getByRole("radiogroup", { name: need }).getByRole("radio", { name: new RegExp(`^${way}`) }).press("Space");
    const choose = async (rota: string, routes: string, notes: string) => {
      await pick("Guide schedule", rota);
      await pick("Route planner", routes);
      await pick("Evening messages", notes);
    };
    const when = (name: string) => expect(t.getByRole("heading", { name })).toBeFocused();

    await shot("roots-1-start");
    await expect(t.getByRole("button", { name: "Live the first six months" })).toBeDisabled();
    await choose("Build it", "Build it", "Build it");
    await expect(status).toContainText("$7,000 of $40,000");
    await press("Live the first six months");
    await when("First six months");
    await press("Live six more months");
    await when("End of the first year");
    await expect(t.getByText("Tove leaves, and the app stops working").first()).toBeVisible();
    await shot("roots-2-left");
    await clean(page);
    await press("Live six more months");
    await press("Live six more months");
    await when("It cost too much, and walkers noticed");
    await shot("roots-3-bad");
    await clean(page);

    // Two other years next: start with a built schedule, then move to a bought one.
    await press("Choose again");
    await when("Choose one for each");
    await choose("Build it", "Build it", "Put it together");
    await t.getByRole("listitem").filter({ hasText: "Route planner" }).getByRole("checkbox", { name: /second person/ }).press("Space");
    await press("Live the first six months");
    await when("First six months");
    await pick("Guide schedule", "Buy it");
    await expect(status).toContainText("$18,000 of $40,000");
    await shot("roots-4-switch");
    for (let i = 0; i < 3; i++) await press("Live six more months");
    await when("Two good years");
    await expect(status).toContainText("2 bad weeks");
    await shot("roots-5-good");
    await clean(page);

    await press("Try two other years");
    await when("Choose one for each");
    await expect(t.getByRole("radiogroup", { name: "Guide schedule" }).getByRole("radio", { name: /^Build it/ })).toBeChecked();
  });

  test(`tryout: choose, use a quick version, choose again (${width}px)`, async ({ page }) => {
    const { t, shot, press } = await open(page, width, "Choose, try it for a week, choose again");
    await t.getByRole("radio", { name: /^ToolCloud/ }).press("Space");
    await shot("tryout-1-before");
    await press("Use a quick version for a week");
    await expect(t.getByRole("heading", { name: "Your week with the quick version" })).toBeFocused();
    await t.getByRole("radio", { name: /^ToolCloud/ }).press("Space");
    await expect(t.getByRole("status")).toContainText("does 1 of the 3");
    await t.getByRole("radio", { name: /^Shed Book/ }).press("Space");
    await expect(t.getByRole("status")).toContainText("$55 a month less than ToolCloud");
    await shot("tryout-2-after");
    await clean(page);
    await press("Start over");
    await expect(t.getByRole("button", { name: "Use a quick version for a week" })).toBeDisabled();
  });
}
