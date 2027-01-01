import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Look into it, then tell Gwen" (P5.7): lose, take it out for everybody with and without notice, then reach the good endings with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`sixweeks: compare, decide by group, set a day (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/p5-shipping-ai-features/07-six-weeks-later");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const t = page.getByRole("region", { name: "Look into it, then tell Gwen", exact: true });
    const status = t.getByRole("status");
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/sixweeks-${width}-${n}.png` }); } };
    const press = (name: string | RegExp) => t.getByRole("button", { name }).press("Enter");
    const spend = async (what: string) => {
      await press(new RegExp(`^Spend .*: ${what}$`));
      await expect(t.getByRole("heading", { name: what })).toBeFocused();
    };
    const decide = (group: string, move: string) => t.getByRole("group", { name: new RegExp(`^${group} customers`) }).getByRole("radio", { name: move }).press("Space");
    const pick = (name: RegExp) => t.getByRole("radio", { name }).press("Space");
    await t.scrollIntoViewIfNeeded();
    if (SHOTS) await page.waitForTimeout(1500); // the step fades in
    await shot("start");

    // Look at the flattering numbers, and leave no time for the one that matters.
    for (const what of ["Total questions asked", "Thumbs-up rate", "Who uses it", "Who asks, then writes to Support anyway"]) await spend(what);
    await expect(status).toHaveText("1 hour left");
    await expect(t.getByRole("button", { name: /Customers who don't have it yet/ })).toBeDisabled();
    await press("Decide what to recommend");
    await expect(t.getByRole("heading", { name: "Your recommendation" })).toBeFocused();
    await press("Tell Gwen");
    await expect(status).toHaveText("Decide what happens for new customers first.");
    for (const g of ["New", "Small", "Large"]) await decide(g, "Keep it");
    await pick(/How many questions people ask it/);
    await pick(/more data/);
    await press("Tell Gwen");
    await expect(t.getByRole("heading", { name: "Three months later" })).toBeFocused();
    await expect(status).toHaveText("Still popular, and now everybody has it");
    await shot("popular");

    // The right decision, with nothing to back it up.
    await press("Change your recommendation");
    await decide("Small", "Take it out");
    await decide("Large", "Take it out");
    await pick(/two weeks' notice/);
    await pick(/How-to tickets and finished setups/);
    await pick(/In six weeks/);
    await press("Tell Gwen");
    await expect(status).toHaveText("Gwen couldn't tell if it was the assistant");
    await shot("unproven");

    // Everything but who finishes setup: keeping it can't be defended, and taking it out is sensible.
    await press("Start the day over");
    for (const what of ["Customers who don't have it yet", "Read 30 conversations", "What it costs for each group"]) await spend(what);
    await expect(status).toHaveText("0 hours left");
    await press("Decide what to recommend");
    await decide("New", "Keep it");
    await decide("Small", "Take it out");
    await decide("Large", "Take it out");
    await pick(/two weeks' notice/);
    await pick(/How-to tickets and finished setups/);
    await pick(/In six weeks/);
    await press("Tell Gwen");
    await expect(status).toHaveText("Gwen did the sum, and took it out");
    await shot("undersold");
    await press("Change your recommendation");
    await decide("New", "Take it out");
    await press("Tell Gwen");
    await expect(status).toHaveText("A sensible decision, with one number missing");
    await expect(t.getByText("What you missed")).toBeVisible();
    await expect(t.getByText(/would have left \$3,048 a month/)).toBeVisible();
    await shot("all-out-notice");
    await clean(page);
    await press("Change your recommendation");
    await pick(/Switch it off tonight/);
    await press("Tell Gwen");
    await expect(status).toHaveText("Switched off overnight, and back on by Friday");
    await shot("all-out-tonight");

    await press("Start the day over");
    for (const what of ["Customers who don't have it yet", "Who finishes setting up", "What it costs for each group", "Who uses it"]) await spend(what);
    await expect(status).toHaveText("0 hours left");
    await shot("found");
    await press("Decide what to recommend");
    await decide("New", "Keep it");
    await decide("Small", "Take it out");
    await decide("Large", "Take it out");
    await pick(/two weeks' notice/);
    await pick(/How-to tickets and finished setups/);
    await pick(/In six weeks/);
    await shot("decide");
    await press("Tell Gwen");
    await expect(status).toHaveText("Kept for the customers it helps");
    await expect(t.getByText("$3,048", { exact: true })).toBeVisible();
    await shot("focus");

    await press("Change your recommendation");
    await decide("Large", "Change it");
    await press("Tell Gwen");
    await expect(status).toHaveText("Kept for new customers, and fixed for large ones");
    await expect(t.getByText("$4,108", { exact: true })).toBeVisible();
    await shot("rework");
    await clean(page);
  });
}
