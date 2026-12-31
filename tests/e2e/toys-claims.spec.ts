import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "As strong as your evidence" (U2.5): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`claims: match each line to its evidence (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u2-your-work-with-agents/03-writing");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "As strong as your evidence", exact: true });
    const status = t.getByRole("status");
    const dial = t.getByRole("slider");
    const line = (name: string) => t.getByRole("button", { name }).press("Enter");
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/claims-${width}-${n}.png`, style: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" }); } };

    // The agent's version looks fine to everyone until it's sent.
    await expect(t.getByText("Acting on it")).toHaveCount(4);
    await t.getByRole("button", { name: "Send it to all four" }).press("Enter");
    await expect(status).toContainText("where “everyone” came from");
    await expect(status).toContainText("2 other lines");
    await shot("lost");
    await clean(page);
    await expect(t.getByRole("button", { name: "Change that line" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dial).toBeFocused();

    // Too weak, and Lee can't use it. One step up is what the notes say.
    await page.keyboard.press("Home");
    await expect(t.getByText("Not acting")).toHaveCount(1);
    await page.keyboard.press("ArrowRight");
    await expect(dial).toHaveAttribute("aria-valuetext", /^9 of the 12/);

    await line("Every team can start");
    await dial.press("ArrowLeft");
    await line("It will save us");
    await dial.press("ArrowLeft");
    await shot("open");
    await t.getByRole("button", { name: "Send it to all four" }).press("Enter");
    await expect(status).toContainText("You guessed.");

    await page.keyboard.press("Enter");
    await dial.press("ArrowLeft");
    await t.getByRole("button", { name: "Send it to all four" }).press("Enter");
    await expect(status).toContainText("All four could rely on what you wrote.");
    await shot("won");
    await clean(page);
  });
}
