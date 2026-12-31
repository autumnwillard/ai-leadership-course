import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "The customer list can only get out when all three are on" (U2.3): each switch by keyboard, on a phone and a desktop, then axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`leak: any switch stops it, and one leaves the job possible (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u2-your-work-with-agents/04-mcp-in-practice");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const f = page.getByRole("figure", { name: "The customer list can only get out when all three are on", exact: true });
    const status = f.getByRole("status");
    const shot = async (n: string) => { if (SHOTS) { await f.scrollIntoViewIfNeeded(); await page.waitForTimeout(1200); await f.screenshot({ path: `${SHOTS}/leak-${width}-${n}.png`, style: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" }); } };

    await expect(status).toContainText("It could.");
    await shot("all-on");
    await clean(page);

    for (const [name, brief, n] of [
      [/something private/, "Yes. The brief never needed", "no-private"],
      [/an outsider wrote/, "Not all of it. Priya wants", "no-outsider"],
      [/send things out/, "Not all of it. Whatever it writes", "no-sending"],
    ] as const) {
      const sw = f.getByRole("switch", { name });
      await sw.press("Space");
      await expect(sw).not.toBeChecked();
      await expect(status).toContainText("list out?No.");
      await expect(status).toContainText(brief);
      await shot(n);
      if (n === "no-private") await clean(page);
      await sw.press("Enter");
      await expect(status).toContainText("It could.");
    }

    for (const sw of await f.getByRole("switch").all()) await sw.press("Space");
    await shot("all-off");
  });
}
