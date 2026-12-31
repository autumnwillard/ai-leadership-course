import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// U0.1, the first lesson: write a sentence like a language model, by keyboard and mouse, then the
// figures, on a desktop and a phone, with axe.

const SHOTS = process.env.SHOT_DIR;
const NAV = { timeout: 60_000 };
const LESSON = "/m/u0-start-here/00-what-ai-is";

const toy = (page: Page) => page.getByRole("region", { name: "What comes next?", exact: true });
const next = (page: Page, word: string) => toy(page).getByRole("button", { name: word });
const say = (page: Page) => toy(page).getByRole("status");

async function open(page: Page) {
  await page.goto(LESSON);
  await expect(page.getByRole("button", { name: "Mark complete" })).toBeVisible(NAV);
  await page.waitForLoadState("networkidle");
}

async function expectNoAxeViolations(page: Page) {
  // Next drops the title for a moment while it refreshes after a save.
  await page.waitForTimeout(500);
  await expect(page).toHaveTitle(/\S/);
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

test.beforeEach(() => test.slow()); // first compiles under `next dev`

test("the toy works by keyboard, and keeps the keyboard's place", async ({ page }) => {
  await open(page);
  await next(page, "Canberra,").focus();
  await page.keyboard.press("Tab");
  await expect(next(page, "Sydney,")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(next(page, "home to")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(next(page, "the famous Opera House.")).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(say(page)).toContainText("The capital of Australia is Sydney, home to the famous Opera House. False.");
  const again = toy(page).getByRole("button", { name: "Write another" });
  await expect(again).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(next(page, "Canberra,")).toBeVisible();
  await expect(toy(page).getByRole("button", { name: "Let the model pick" })).toBeFocused();
});

test("the toy works by mouse, and the same start gives different sentences", async ({ page }) => {
  await open(page);
  for (const w of ["Canberra,", "not", "Sydney."]) await next(page, w).click();
  await expect(say(page)).toContainText("Canberra, not Sydney. True.");
  await toy(page).getByRole("button", { name: "Write another" }).click();
  for (const w of ["a", "city", "called Sydney."]) await toy(page).getByRole("button", { name: new RegExp(`^${w} ?\\d`) }).click();
  await expect(say(page)).toContainText("a city called Sydney. False.");

  const log = toy(page).getByRole("listitem");
  await expect(log).toHaveCount(2);
  await expect(log.nth(0)).toContainText("True");
  await expect(log.nth(1)).toContainText("False");
});

test("the model picks by the bars", async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    Math.random = () => 0.5; // past Canberra's 46%, so Sydney
  });
  const pick = toy(page).getByRole("button", { name: "Let the model pick" });
  await pick.click();
  await expect(say(page)).toContainText("The capital of Australia is Sydney,");
  await pick.click();
  await pick.click();
  await expect(say(page)).toContainText("False.");
});

for (const width of [1280, 390]) {
  test(`fits and passes axe at ${width}px`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    for (const w of ["Canberra,", "not", "Sydney."]) await next(page, w).click();
    await toy(page).getByRole("button", { name: "Write another" }).click();
    for (const w of ["Sydney,", "home to", "the famous Opera House."]) await next(page, w).click();
    if (SHOTS) await toy(page).screenshot({ path: `${SHOTS}/intro-toy-${width}.png` });

    // Step the chatbot into an agent, all the way round.
    const steps = page.getByRole("figure", { name: /^A chatbot answers/ });
    for (let i = 0; i < 5; i++) await steps.getByRole("button", { name: "Next step" }).press("Enter");
    await expect(steps).toContainText("6/6 It comes back to you");

    if (SHOTS) await page.getByRole("figure", { name: /^Everyone takes/ }).screenshot({ path: `${SHOTS}/route-${width}.png` });
    // The route map says how many lessons each part has.
    await expect(page.getByRole("img", { name: /^A route map\. Use: \d+ (lessons|of \d+ ready)\./ })).toBeVisible();

    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.waitForTimeout(600); // fades
    await expectNoAxeViolations(page);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/intro-${width}.png`, fullPage: true });
    expect(errors).toEqual([]);
  });
}
