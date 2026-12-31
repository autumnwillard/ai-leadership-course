import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "What would you do with each source?" (P1.3): decide on all four with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`sources: decide, then compare (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/p1-how-ai-is-changing-product/03-whose-advice-to-trust");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "What would you do with each source?", exact: true });
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/sources-${width}-${n}.png` }); } };
    const compare = t.getByRole("button", { name: "Compare with this lesson" });
    // Arrow keys move a radio, from the first one.
    const choose = async (first: string, steps: number) => {
      await t.getByRole("radio", { name: first }).focus();
      await page.keyboard.press("Space");
      for (let i = 0; i < steps; i++) await page.keyboard.press("ArrowDown");
      await expect(page.locator(":focus")).toBeChecked();
    };
    const decide = async (question: number, verdict: number) => {
      await choose("Have they done it themselves?", question);
      await choose("Follow them", verdict);
      await compare.press("Enter");
    };

    // Nothing gives the lesson's answer away before you've decided.
    await expect(compare).toBeDisabled();
    await expect(t.getByText("Decided it for this lesson")).toHaveCount(0);
    await choose("Have they done it themselves?", 2);
    await expect(t.getByRole("radio", { name: "What do they sell?" })).toBeChecked();
    await expect(compare).toBeDisabled();
    await shot("deciding");

    await decide(2, 1);
    await expect(t.getByRole("heading", { name: "You said read with care. This lesson says follow them" })).toBeFocused();
    await expect(t.getByText("Decided it for you")).toBeVisible();
    await expect(t.getByText("Decided it for this lesson")).toBeVisible();
    await shot("differs");
    await clean(page);

    await t.getByRole("button", { name: "Next: Husain and Shankar" }).press("Enter");
    await expect(t.getByRole("heading", { name: "Hamel Husain and Shreya Shankar" })).toBeFocused();
    await decide(1, 0);
    await expect(t.getByRole("heading", { name: "You and this lesson agree: follow them" })).toBeFocused();
    await shot("agrees");

    // Any source can come next.
    await t.getByRole("button", { name: /^Anthropic/ }).press("Enter");
    await decide(2, 2);
    await expect(t.getByRole("heading", { name: "You and this lesson agree: use for one thing only" })).toBeFocused();
    await expect(t.getByText("3 of 4 decided")).toBeVisible();
    await t.getByRole("button", { name: "Next: Cagan" }).press("Enter");
    await expect(t.getByRole("heading", { name: "Marty Cagan" })).toBeFocused(); // focus moves before the next key
    await decide(1, 1);
    await expect(t.getByRole("heading", { name: "All four sell something, so that can't decide it" })).toBeVisible();
    await expect(t.getByRole("status")).toContainText("the same as this lesson for 3 of 4");
    await shot("all");
    await clean(page);

    await t.getByRole("button", { name: "Start over" }).press("Enter");
    await expect(t.getByRole("heading", { name: "Teresa Torres" })).toBeFocused();
    await expect(t.getByRole("radio", { checked: true })).toHaveCount(0);
  });
}
