import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Find a way to work that suits you" (U1.1): answer by keyboard, change an answer, compare all six, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(async () => {
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  }).toPass({ timeout: 20_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`windows: find a way to work (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u1-agent-craft/01-the-agent-loop-felt");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Find a way to work that suits you", exact: true });
    const pick = (name: string) => t.getByRole("radio", { name, exact: true }).press("Space");
    const first = (name: string) => t.getByRole("heading", { name: `Try this first: ${name}`, exact: true });
    const shot = async (n: string) => {
      if (!SHOTS) return;
      await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
      await page.waitForTimeout(600);
      await t.screenshot({ path: `${SHOTS}/windows-${width}-${n}.png` });
    };

    await pick("In documents, email and meetings");
    await expect(t.getByText("3 more to answer.")).toBeVisible();
    await pick("Making a prototype, or changing some code");
    await pick("One. I'd like to follow along");
    await pick("Just Claude, or none yet");
    await expect(first("The Code tab in Claude's app")).toBeVisible();
    await expect(t.getByText("Also worth a look")).toHaveCount(0);
    await shot("code");

    // Arrow keys move between the answers to one question.
    await t.getByRole("radio", { name: "Just Claude, or none yet" }).press("ArrowDown");
    await expect(first("T3 Code")).toBeVisible();
    await shot("t3");
    await pick("In a terminal, typing commands");
    await pick("A few, and I'll check on them");
    await expect(first("herdr")).toBeVisible();
    await clean(page);

    await t.getByText("Compare all six").press("Enter");
    await expect(t.getByRole("heading", { name: "VS Code", exact: true })).toBeVisible();
    await clean(page);
    await shot("all");

    await t.getByRole("button", { name: "Clear my answers" }).press("Enter");
    await expect(t.getByText("Your suggestion will show up here.")).toBeVisible();
  });
}
