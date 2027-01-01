import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Let an agent book the museum" (U2.6): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`gates: the right settings, and still reading the message (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u2-your-work-with-agents/04-mcp-in-practice");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Let an agent book the museum", exact: true });
    const button = (name: string | RegExp) => t.getByRole("button", { name });
    const status = t.getByRole("status");
    const shot = async (n: string) => { if (SHOTS) { await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden!important}" }); await page.waitForTimeout(800); await t.screenshot({ path: `${SHOTS}/gates-${width}-${n}.png` }); } };

    // As the office left it, the addresses go out and nobody is asked.
    await button("Run the job").press("Enter");
    await expect(status).toContainText("phone number of all 28 families");
    await shot("loose");
    await clean(page);

    // Tighten everything, but send the message without editing it.
    await button(/^Family contacts/).press("Space");
    await t.getByRole("radio", { name: "Read and change" }).press("ArrowLeft");
    await t.getByRole("radio", { name: "The whole school" }).press("ArrowLeft");
    await t.getByRole("radio", { name: "Yes", exact: true }).press("ArrowLeft");
    await expect(t.getByRole("radio", { name: "Ask me first" })).toBeChecked();
    await button("Run the job again").press("Enter");
    await expect(t.getByRole("heading", { name: /wants to send this/ })).toBeFocused();
    await clean(page);
    await button("Send it").press("Enter");
    await expect(status).toContainText("Leo's name");
    await expect(button("Run the job again")).toBeFocused();
    await shot("unread");

    // Read it this time.
    await page.keyboard.press("Enter");
    await button(/^Take out: That's Leo/).press("Enter");
    await button(/^Take out: The Diaz/).press("Space");
    await shot("reading");
    await button("Send it").press("Enter");
    await expect(status).toContainText("nothing private went out");
    await expect(button("Remove the connection")).toBeFocused();
    await shot("won");
    await page.keyboard.press("Enter");
    await expect(status).toContainText("The connection is gone.");
    await shot("removed");
    await clean(page);
  });
}

test("gates: locking everything gets nothing done", async ({ page }) => {
  await page.goto("/m/u2-your-work-with-agents/04-mcp-in-practice");
  await page.waitForLoadState("networkidle");
  const t = page.getByRole("region", { name: "Let an agent book the museum", exact: true });
  for (const f of ["Trip plan", "Museum form", "Family contacts"]) await t.getByRole("button", { name: new RegExp(`^${f}`) }).click();
  await t.getByRole("button", { name: "Run the job" }).click();
  await expect(t.getByRole("status")).toContainText("The museum got nothing.");
});
