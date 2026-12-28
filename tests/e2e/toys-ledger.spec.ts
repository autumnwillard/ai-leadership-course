import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Find who's on the wrong bus" (U3.11): lose, change the message and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`ledger: compare the lists, then send one message (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u3-scaling-yourself/11-check-a-connected-agent");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const t = page.getByRole("region", { name: "Find who's on the wrong bus", exact: true });
    const friday = t.getByRole("region", { name: "Friday's list" });
    const record = t.getByRole("region", { name: "The system's record" });
    const child = (list: typeof friday, name: string) => list.getByRole("button", { name, exact: true });
    const check = t.getByRole("button", { name: "Check the ones I marked" });
    const go = t.getByRole("button", { name: "Send the message" });
    const status = t.getByRole("status");
    const pick = (name: RegExp) => t.getByRole("radio", { name }).press("Space");
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/ledger-${width}-${n}.png` }); } };

    // A child on both lists lights up in both, and isn't a mistake.
    await child(friday, "Ava").press("Enter");
    await expect(child(record, "Ava")).toHaveAttribute("aria-pressed", "true");
    await check.press("Enter");
    await expect(status).toContainText("Ava is fine.");
    await expect(check).toBeFocused();
    await child(record, "Ava").press("Enter");
    for (const n of ["Dina", "Hugo", "Kim", "Leo"]) await child(friday, n).press("Space");
    await check.press("Enter");
    await expect(status).toContainText("there are more");
    await shot("1-marking");
    await child(record, "Nora").press("Enter");
    await check.press("Enter");
    await expect(t.getByRole("heading", { name: "2. Send your agent back" })).toBeFocused();

    // Nothing is sent until every part is chosen.
    await go.press("Enter");
    await expect(status).toContainText("Choose one line for each part");
    await pick(/^Go through your search results/);
    await pick(/^Put Nora back/);
    await pick(/^Double-check/);
    await go.press("Enter");
    await expect(status).toContainText("Four children are waiting");
    await expect(t.getByText("(wrong bus)")).toHaveCount(4);
    await expect(go).toBeFocused();
    await shot("2-waiting");

    await pick(/^Do a new search/);
    await expect(status).toContainText("Send it"); // the old result is gone
    await go.press("Enter");
    await expect(status).toContainText("Theo is on the wrong bus");
    await shot("3-theo");

    await pick(/^Open every page/);
    await go.press("Enter");
    await expect(status).toContainText("the report doesn't show you that");
    await pick(/^List each child/);
    await go.press("Enter");
    await expect(status).toContainText("Everyone is on the right bus, and you can check it.");
    await expect(t.getByText("(wrong bus)")).toHaveCount(0);
    await shot("4-won");
    await clean(page);
  });
}
