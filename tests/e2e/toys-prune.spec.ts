import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Clear out the theater's file" (U2.8): lose, clear the file and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`prune: keeping or deleting everything loses, sorting it wins (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u2-your-work-with-agents/08-shorten-claude-md");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const t = page.getByRole("region", { name: "Clear out the theater's file", exact: true });
    const go = t.getByRole("button", { name: "Give the agent its jobs" });
    const status = t.getByRole("status");
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(400); await t.screenshot({ path: `${SHOTS}/prune-${width}-${n}.png` }); } };
    const set = async (line: RegExp, choice: string | RegExp) => {
      const b = t.getByRole("button", { name: line });
      if ((await b.getAttribute("aria-expanded")) === "false") await b.press("Enter");
      await expect(b).toBeFocused();
      const radio = t.getByRole("radio", { name: choice });
      await radio.press("Space");
      await expect(radio).toBeChecked();
    };
    const LINES = [/five folders/, /professional work/, /Tickets cost/, /Thank Nora/, /Keep emails short/, /If a show has/, /seats-new/, /14 steps/];

    await go.press("Enter");
    await expect(status).toContainText("0 of 3 jobs came out right. The file has 25 lines");
    await expect(go).toBeFocused();
    await shot("1-crowded");

    for (const l of LINES) await set(l, "Delete it");
    await expect(status).toContainText("You've changed the file"); // the old results are marked as old
    await go.press("Enter");
    await expect(status).toContainText("The file is empty");
    await expect(t.getByText("Went wrong", { exact: true })).toHaveCount(3);
    await shot("2-empty");

    await set(LINES[7], /^Move it/);
    await set(LINES[5], "Keep it as it is");
    await set(LINES[4], /IMPORTANT/);
    await go.press("Enter");
    await expect(status).toContainText("1 of 3 jobs came out right.");
    await expect(t.getByText(/Row K was never built/)).toBeVisible(); // the dull line that mattered
    await shot("3-partly");

    await set(LINES[6], "Keep it as it is");
    await set(LINES[4], /under 60 words/);
    await shot("4-open");
    await go.press("Enter");
    await expect(status).toContainText("3 of 3 jobs came out right. The file went from 25 lines to 3");
    await shot("5-won");
    await clean(page);
  });
}
