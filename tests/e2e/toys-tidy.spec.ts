import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Clear up a shared list" (U3.10): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`tidy: limit it, check the list, try two (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u3-scaling-yourself/10-change-a-shared-tool");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const t = page.getByRole("region", { name: "Clear up a shared list", exact: true });
    const status = t.getByRole("status");
    const button = (name: string | RegExp) => t.getByRole("button", { name });
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(600); await t.screenshot({ path: `${SHOTS}/tidy-${width}-${n}.png` }); } };

    // Everything on, and the whole job at once.
    await button("Ask the agent").press("Enter");
    await expect(status).toContainText("nobody can bring them back");
    await expect(status).toContainText("Ben, Mia and Leah lost their bookings");
    await expect(t.getByText("69 emails went out")).toBeVisible();
    await shot("1-lost");
    await button("Try again").press("Enter");
    await expect(button("Ask the agent")).toBeFocused();

    // A list first, but the extra tools are still on: the trial shows it.
    await t.getByRole("radio", { name: /Show me what you'd remove/ }).press("Space");
    await button("Ask the agent").press("Enter");
    await expect(status).toContainText("Nothing has changed yet.");
    await button("Try the first two").press("Enter");
    await expect(status).toContainText("It had only done two pairs");
    await expect(button("Try again")).toBeFocused();

    // The right list, all at once: three people lose their bookings.
    for (const name of [/^Delete an entry/, /^Rename an entry/, /^Email all members/]) await t.getByRole("checkbox", { name }).press("Space");
    await button("Ask the agent").press("Enter");
    await button("Take off the list: pair 2, drill").press("Enter");
    await button("Take off the list: pair 5, saw").press("Space");
    await expect(status).toContainText("4 of the 6 pairs");
    await shot("2-list");
    await button("Do the whole list").press("Enter");
    await expect(status).toContainText("lost their bookings");
    await expect(button("Try again")).toBeFocused();
    await page.keyboard.press("Enter");

    // Two first, then a better instruction. The list remembers what was struck out.
    await button("Ask the agent").press("Enter");
    await button("Try the first two").press("Enter");
    await expect(status).toContainText("It has done two and stopped.");
    await expect(t.getByText("Ben's booking for Saturday: canceled")).toBeVisible();
    await shot("3-tried");
    await t.getByRole("radio", { name: /keep that one and hide the other/ }).press("Space");
    await button("Send it, and finish the job").press("Enter");
    await expect(status).toContainText("Every item is on the list once");
    await expect(button("Play it again")).toBeFocused();
    await shot("4-won");
    await clean(page);
  });
}
