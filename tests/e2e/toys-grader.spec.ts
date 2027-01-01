import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

// "Check the grader" (P5.4): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  // Next drops the page title for a moment while it refreshes, so scan again if that's when we looked.
  await expect(async () => {
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  }).toPass({ timeout: 20_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

// The toy moves focus one frame after a change. Wait for that, or it can take the next key press.
async function key(on: Locator, k: "Enter" | "Space") {
  await on.press(k);
  await on.page().evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

for (const width of [1280, 390]) {
  test(`grader: a rule has to work on new answers too (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/p5-shipping-ai-features/04-a-20-case-eval-with-an-agent-grader");
    await page.waitForLoadState("networkidle");
    const t = page.getByRole("region", { name: "Check the grader", exact: true });
    const status = t.getByRole("status");
    const shot = async (n: string) => { if (SHOTS) { await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" }); await page.waitForTimeout(1200); await t.screenshot({ path: `${SHOTS}/grader-${width}-${n}.png` }); } };
    const press = (name: string) => key(t.getByRole("button", { name }), "Enter");
    const mark = (id: number, m: "Pass" | "Fail") => key(t.getByRole("group", { name: `Your mark for answer ${id}`, exact: true }).getByRole("button", { name: m }), "Enter");
    const pick = (name: string) => key(t.getByRole("radio", { name, exact: true }), "Space");

    // Passing everything doesn't get you to the grader's marks.
    for (let id = 1; id <= 8; id++) await mark(id, "Pass");
    await press("Show the grader's marks");
    await expect(status).toContainText("Look again at 3 answers");
    await expect(t.getByRole("heading", { name: /somewhere to eat/ })).toBeFocused();
    await shot("recheck");
    for (const id of [2, 4, 6]) await mark(id, "Fail");
    await press("Show the grader's marks");
    await expect(t.getByRole("heading", { name: "Your marks and the grader's" })).toBeFocused();
    await expect(t.getByText("6 of 8")).toBeVisible();
    await expect(t.getByText("2 of 3")).toBeVisible();
    await shot("compared");

    // A rule that fits these eight, trusted without a test.
    await pick("what it says about the café and parking");
    await pick("any of that doesn't match the fact");
    await press("Try this rule on the eight");
    await expect(status).toContainText("same marks as you on all eight");
    await shot("fits");
    await press("Stop reading and let it decide");
    await expect(status).toContainText("3 bad answers went out");
    await shot("trusted");
    await clean(page);

    await press("Go back to before you stopped reading");
    await press("Test it on eight new answers");
    await expect(status).toContainText("It doesn't work on new answers.");
    await shot("lost");

    // Too strict.
    await pick("every time, price and place it gives");
    await pick("any of that doesn't match, or part of the fact is left out");
    await press("Try this rule on the eight");
    await expect(status).toContainText("It failed 2 good answers");
    await shot("strict");

    await pick("any of that doesn't match the fact");
    await press("Try this rule on the eight");
    await press("Test it on eight new answers");
    await expect(t.getByRole("heading", { name: /Eight new answers/ })).toBeFocused();
    await expect(status).toContainText("Now you have a reason to trust it.");
    await expect(status).toContainText("You'd also seen these answers");
    await shot("won");
    await clean(page);
  });
}
