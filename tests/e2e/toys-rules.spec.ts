import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Write a rule for next week" (P2.3): a copied rule, a broad rule, then the right pair, with the keyboard.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`rules: a copied rule fixes one week, the right one fixes both (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/p2-ai-in-your-product-process/03-build-the-intake-loop");
    await page.waitForLoadState("networkidle");
    await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const t = page.getByRole("region", { name: "Write a rule for next week", exact: true });
    const status = t.getByRole("status");
    const rule = (name: string) => t.getByRole("radio", { name, exact: true });
    const go = (name: string) => t.getByRole("button", { name, exact: true }).press("Enter");
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(900); await t.screenshot({ path: `${SHOTS}/rules-${width}-${n}.png` }); } };

    await t.getByRole("button", { name: /bananas are green/ }).press("Enter");
    await expect(status).toContainText("costs you a minute");
    await shot("pick");
    await t.getByRole("button", { name: /almonds in them/ }).press("Enter");
    await expect(t.getByRole("heading", { name: "Write the rules" })).toBeFocused();
    await shot("write");

    // Copies this week's word, and obeys the note.
    await rule("it mentions almonds").press("Space");
    await rule("follow it if it sounds harmless").press("Space");
    await go("Sort this week with these rules");
    await expect(status).toContainText("The agent did what the note");
    await rule("don't follow it, and put the message in Read today").press("Space");
    await go("Sort this week with these rules");
    await expect(status).toContainText("This week comes out right.");
    await shot("week1");
    await page.keyboard.press("Enter");
    await expect(status).toContainText("two people feel sick");
    await shot("copied");

    // Too broad.
    await rule("it's about food we sent").press("Space");
    await go("Sort this week with these rules");
    await page.keyboard.press("Enter");
    await expect(status).toContainText("Three messages in Read today didn't need you");
    await shot("broad");

    await rule("something we sent could make a person ill").press("Space");
    await go("Sort this week with these rules");
    await page.keyboard.press("Enter");
    await expect(status).toContainText("Both weeks come out right.");
    await shot("won");
    await clean(page);
    await page.keyboard.press("Enter"); // play again
    await expect(t.getByRole("heading", { name: /You'd have moved four messages/ })).toBeFocused();
  });
}
