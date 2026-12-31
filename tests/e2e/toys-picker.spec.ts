import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// The "Which one would you use?" toy (U3.4): play it with the keyboard on a phone and a desktop, then run axe.
test.describe.configure({ timeout: 90_000 });

for (const width of [1280, 390])
  test(`picker at ${width}px: poor choices explain themselves, and the six best fits win`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u3-scaling-yourself/03-hooks");
    const t = page.getByRole("region", { name: "Which one would you use?", exact: true });
    const radio = (name: RegExp) => t.getByRole("radio", { name });

    // Arrow keys move from a poor fit to the right one, and the result follows at once.
    await expect(t.getByRole("status")).toHaveText("Choose one to find out.");
    await expect(async () => {
      await radio(/^Prompt/).press("Space");
      await expect(t.getByRole("status")).toContainText("typing the same request again", { timeout: 500 });
    }).toPass();
    await expect(t.getByText("Wrong", { exact: true })).toHaveCount(4);
    await page.keyboard.press("ArrowRight");
    await expect(radio(/^CLAUDE\.md/)).toBeFocused();
    await expect(t.getByRole("status")).toContainText("Good fit.");
    await expect(t.getByText("1 of 6 solved")).toBeVisible();

    for (const part of [/^Prompt/, /^Hook/, /^Skill/, /^MCP/, /^Subagent/]) {
      await t.getByRole("button", { name: "Next situation" }).press("Enter");
      await radio(part).press("Space");
      await expect(t.getByRole("status")).toContainText("Good fit.");
    }
    await expect(t.getByText(/^All six\./)).toBeVisible();
    await expect(t.getByRole("button", { name: "Next situation" })).toHaveCount(0);

    // A solved one can be replayed, and a poor choice un-solves it.
    await t.getByRole("button", { name: /Hiring news/ }).press("Enter");
    await radio(/^CLAUDE\.md/).press("Space");
    await expect(t.getByText("5 of 6 solved")).toBeVisible();

    await page.waitForTimeout(500);
    await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
