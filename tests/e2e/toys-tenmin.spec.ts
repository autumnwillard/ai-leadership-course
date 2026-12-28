import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Ten minutes before it goes out" (U1.6): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`tenmin: only reading by harm stops all three mistakes (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u1-agent-craft/06-review-output-fast");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Ten minutes before it goes out", exact: true });
    const status = t.getByRole("status");
    const shot = async (n: string) => { if (SHOTS) { await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}.tenmin-clock{position:static!important}" }); await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/tenmin-${width}-${n}.png` }); } };
    const read = (name: string) => t.getByRole("button", { name: `Read ${name}` }).press("Enter");
    const hold = (name: string) => t.getByRole("button", { name: `Hold back ${name}` }).press("Space");

    // From the top down, the booklet uses up the time.
    await read("Trip booklet");
    await expect(t.getByRole("heading", { name: "Trip booklet" })).toBeFocused();
    await expect(status).toContainText("4 minutes left");
    await read("Card payments");
    await hold("Card payments");
    await read("Name badges");
    await expect(status).toContainText("No time left");
    await expect(t.getByRole("button", { name: "No time Email to families" })).toBeDisabled();
    await shot("stuck");
    await t.getByRole("button", { name: "Hold back 1 and send the rest" }).press("Enter");
    await expect(status).toContainText("2 of the 3 serious mistakes went out.");
    await expect(t.getByRole("heading", { name: "What happened after 9:00" })).toBeFocused();
    await shot("lost");

    // Holding back something that's fine isn't a win.
    await t.getByRole("button", { name: "Try again" }).press("Enter");
    for (const n of ["Card payments", "Email to families", "Museum tickets"]) { await read(n); await hold(n); }
    await expect(status).toContainText("3 minutes left");
    await read("Bus booking");
    await hold("Bus booking");
    await shot("reading");
    await t.getByRole("button", { name: "Hold back 4 and send the rest" }).press("Enter");
    await expect(status).toContainText("also held back something that was fine");

    await t.getByRole("button", { name: "Try again" }).press("Enter");
    for (const n of ["Card payments", "Email to families", "Museum tickets"]) { await read(n); await hold(n); }
    await t.getByRole("button", { name: "Hold back 3 and send the rest" }).press("Enter");
    await expect(status).toContainText("You stopped all three serious mistakes. You had 3 minutes to spare.");
    await shot("won");
    await clean(page);
  });
}
