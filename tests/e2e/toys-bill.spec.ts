import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Where did $8,000 go?" (J4.1): take the bill apart, cap everybody, then fix the waste, by keyboard, on a phone and a desktop, then axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`bill: take it apart, then change it (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/j4-cost-and-impact/01-why-the-bill-rose-when-prices-fell");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Where did $8,000 go?", exact: true });
    const status = t.getByRole("status");
    const press = (name: string | RegExp) => t.getByRole("button", { name }).press("Enter");
    const change = async (part: RegExp, action: RegExp) => { await press(part); await press(action); };
    const shot = async (n: string) => { if (SHOTS) { await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" }); await page.waitForTimeout(600); await t.screenshot({ path: `${SHOTS}/bill-${width}-${n}.png` }); } };

    await t.scrollIntoViewIfNeeded();
    await expect(status).toContainText("Omar is at the top");
    await shot("start");
    await t.getByRole("radio", { name: "Who spent it" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(t.getByText("It got stuck, and tried the same thing until Monday")).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(status).toContainText("$3,300");
    await shot("got");
    await clean(page);

    // Dev's idea: the bill falls, and so does the work.
    await press("Choose what to change");
    await expect(t.getByRole("heading", { name: "What will you change?" })).toBeFocused();
    await change(/Everybody at once/, /as Dev suggests/);
    await press("See December");
    await expect(t.getByRole("heading", { name: "Less money spent, and less work finished" })).toBeFocused();
    await shot("lost");
    await clean(page);

    await press("Start over");
    await press("Choose what to change");
    await change(/One weekend job/, /at \$50/);
    await change(/The nightly report/, /Ask who reads it/);
    await change(/Jobs done again/, /what “done” means/);
    await expect(status).toContainText("That's three changes");
    await press(/Three new people/);
    await expect(t.getByRole("button", { name: /Pair each of them/ })).toBeDisabled();
    await shot("change");
    await clean(page);
    await press("See December");
    await expect(status).toContainText("A smaller bill, and more work finished");
    await expect(status).toContainText("$5,150");
    await shot("won");
    await clean(page);
  });
}
