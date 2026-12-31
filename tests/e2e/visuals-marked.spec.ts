import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The marked proposal (U2.5): open lines by keyboard, then show every note, on a phone and a desktop, then axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`marked: find the problems in the proposal (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u2-your-work-with-agents/03-writing");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const f = page.getByRole("figure", { name: "Which of these lines would your readers question?", exact: true });
    const status = f.getByRole("status");
    const line = (name: string) => f.getByRole("button", { name });
    const shot = async (n: string) => { if (SHOTS) { await f.scrollIntoViewIfNeeded(); await page.waitForTimeout(1200); await f.screenshot({ path: `${SHOTS}/marked-${width}-${n}.png`, style: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" }); } };

    await expect(status).toHaveText("0 of 7 problems marked.");
    await shot("start");
    await clean(page);

    // A sound line doesn't count. A problem does, and stays marked when its note is closed.
    await line("One customer told us").press("Enter");
    await expect(f.getByText("This is fine.").filter({ visible: true })).toHaveCount(1);
    await expect(status).toHaveText("0 of 7 problems marked.");
    await line("Recovers 25%").press("Space");
    await expect(f.getByText("one vet's guess")).toBeVisible();
    await expect(status).toHaveText("1 of 7 problems marked.");
    await shot("some");
    await line("Recovers 25%").press("Enter");
    await expect(f.getByText("one vet's guess")).toBeHidden();
    await expect(status).toHaveText("1 of 7 problems marked.");

    await line("Show every note").press("Enter");
    await expect(f.getByText("Problem.").filter({ visible: true })).toHaveCount(7);
    await expect(status).toContainText("7 of 7 problems marked. The two biggest numbers");
    await expect(line("Clear the page")).toBeFocused();
    await shot("all");
    await clean(page);
    await page.keyboard.press("Enter");
    await expect(status).toHaveText("0 of 7 problems marked.");
  });
}
