import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Pick five tasks, then choose a tool" (J2.2): an easy set that misses the risk, then a set that shows it, by keyboard, on a phone and a desktop, then axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`ownset: pick, test, decide, and see what happens (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/j2-tools-vendors-and-hype/04-your-personal-eval-set");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Pick five tasks, then choose a tool", exact: true });
    const status = t.getByRole("status");
    const press = (name: string | RegExp) => t.getByRole("button", { name }).press("Enter");
    const shot = async (n: string) => { if (SHOTS) { await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" }); await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/ownset-${width}-${n}.png` }); } };

    await t.scrollIntoViewIfNeeded();
    await expect(t.getByRole("button", { name: "Test both tools" })).toBeDisabled();
    for (const name of [/riddle/, /Tidy up/, /message thread/, /error message/, /leaving card/]) await press(name);
    await expect(status).toHaveText("Your set is ready.");
    await press(/app is down/);
    await expect(status).toHaveText("Your set is full. Take one out first.");
    await shot("picked");
    await press("Test both tools");
    await expect(t.getByRole("heading", { name: "How they did on your five tasks" })).toBeFocused();
    await expect(t.getByRole("row", { name: /^Passed/ })).toContainText("9 of 10");
    await press(/^Switch/);
    await expect(t.getByRole("heading", { name: "Your test didn't warn you" })).toBeFocused();
    await expect(status).toContainText("back by three");
    await shot("lost");
    await clean(page);

    await press("Change my five tasks");
    for (const name of [/riddle/, /leaving card/, /app is down/, /Write tests/]) await press(name);
    await press("Test both tools");
    await shot("results");
    await clean(page);
    await press(/^Stay/);
    await expect(status).toContainText("You stayed, and you could say why");
    await shot("won-stay");
    await press("Decide differently");
    await press(/^Use both/);
    await expect(t.getByRole("heading", { name: "Each tool does what it's good at" })).toBeFocused();
    await shot("won-both");
    await clean(page);
  });
}
