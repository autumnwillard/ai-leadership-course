import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Check five quotes before Monday" (U2.4): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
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

for (const width of [1280, 390]) {
  test(`quotes: search for each one, then read the summary out (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u2-your-work-with-agents/01-research-and-synthesis");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Check five quotes before Monday", exact: true });
    const status = t.getByRole("status");
    const press = (name: string | RegExp) => t.getByRole("button", { name, exact: typeof name === "string" }).press("Enter");
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/quotes-${width}-${n}.png`, style: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" }); } };
    const at = (n: number) => expect(t.getByRole("heading", { name: `Quote ${n} of 5` })).toBeFocused();

    // Typing works too, and Enter searches.
    await t.getByRole("searchbox").fill("“SELL me”");
    await page.keyboard.press("Enter");
    await expect(t.locator("mark")).toHaveText("sell me");
    await press(/^Word for word/);
    await press("Next quote");
    await at(2);

    // The whole quote isn't found, but a few words from it are.
    await press("The whole quote");
    await expect(status).toContainText("one changed word");
    await press("Sunday opening");
    await expect(t.getByText("I don't think")).toBeVisible();
    await shot("search");
    await press(/^Changed/);
    await press("Next quote");
    await at(3);
    await press("one more hour");
    await press(/^Word for word/);
    await press("Next quote");
    await at(4);

    // Finding one half of a joined quote isn't enough.
    await press("come every week");
    await press(/^Word for word/);
    await press("Next quote");
    await at(5);
    await press("tax");
    await press("happily pay");
    await expect(status).toContainText("No match");
    await press(/^Not there/);
    await press("Give the summary to Yara");
    await expect(t.getByRole("heading", { name: "At Monday's meeting" })).toBeFocused();
    await expect(status).toContainText("book sale");
    await shot("lost");
    await clean(page);

    await press("Check quote 4 again");
    await at(4);
    await press("would be perfect");
    await press(/^Changed/);
    await press("Give the summary to Yara");
    await expect(status).toContainText("Every quote is safe to read out.");
    await expect(t.getByText("None of the three visitors asked for Sunday opening.")).toBeVisible();
    await shot("won");
    await clean(page);
  });
}

test("quotes: guessing without searching loses", async ({ page }) => {
  await page.goto("/m/u2-your-work-with-agents/01-research-and-synthesis");
  await page.waitForLoadState("networkidle");
  const t = page.getByRole("region", { name: "Check five quotes before Monday", exact: true });
  for (const [i, mark] of ["Word for word", "Changed", "Word for word", "Changed", "Not there"].entries()) {
    await t.getByRole("button", { name: new RegExp(`^Quote ${i + 1}`) }).click();
    await t.locator(".quotes-marks").getByRole("button", { name: new RegExp(mark) }).click();
  }
  await t.getByRole("button", { name: "Give the summary to Yara" }).click();
  await expect(t.getByRole("status")).toContainText("without finding the line");
  await expect(t.getByRole("status")).toContainText("4 other quotes");
});
