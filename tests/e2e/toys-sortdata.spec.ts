import { createClient } from "@libsql/client";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// J5.3 with the keyboard, on a phone and a desktop: the pasted patient list to a bad and a good ending, then the four jobs.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 180_000 });

async function reset() {
  const db = createClient({ url: "file:data/test.db", timeout: 5000 });
  // The tables exist once the app has migrated; ignore a cold DB.
  await db.batch(["DELETE FROM settings WHERE key = 'scenario:j5-pasted-patient-list'", "DELETE FROM attempts WHERE source = 'scenario' AND objective_id = 'j5.data'"]).catch(() => {});
  db.close();
}
test.beforeEach(reset);
test.afterAll(reset);

async function clean(page: Page) {
  await page.waitForTimeout(600);
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`J5.3: the incident and the four jobs (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/j5-risk-and-governance/03-data-and-shadow-ai");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });

    const s = page.getByRole("region", { name: "Nina got it done by noon" });
    const decide = async (choice: RegExp, title: string) => {
      await s.getByRole("radio", { name: choice }).focus();
      await page.keyboard.press("Space");
      const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.request().headers()["next-action"] !== undefined);
      await s.getByRole("button", { name: "Commit decision" }).press("Enter");
      await saved;
      await expect(s.getByRole("heading", { name: title, exact: true })).toBeFocused();
    };
    await s.scrollIntoViewIfNeeded();
    if (SHOTS) { await page.waitForTimeout(1200); await s.screenshot({ path: `${SHOTS}/paste-${width}-start.png` }); }
    await decide(/Reply in the chat right away/, "Nobody writes anything");
    await decide(/Report Nina and Theo to HR/, "It all goes quiet");
    await expect(s.getByText("Bad ending")).toBeVisible();
    if (SHOTS) await s.screenshot({ path: `${SHOTS}/paste-${width}-bad.png` });

    await s.getByRole("button", { name: "Replay" }).press("Enter");
    await expect(s.getByRole("heading", { name: "Good news in the team chat" })).toBeFocused();
    await decide(/Call Nina now/, "What Nina tells you");
    await decide(/Send your notes to Privacy now/, "Why was the wrong tool the easy one?");
    await decide(/get the tool to accept large files/, "\"So nothing happens to Nina?\"");
    await decide(/Thank Lena/, "A month later");
    await expect(s.getByText("Good ending")).toBeVisible();
    if (SHOTS) await s.screenshot({ path: `${SHOTS}/paste-${width}-good.png` });

    const t = page.getByRole("region", { name: "Get four jobs done without sending the wrong thing", exact: true });
    const status = t.getByRole("status");
    const press = async (name: RegExp | string) => {
      await t.getByRole("button", { name }).focus();
      await page.keyboard.press("Enter");
    };
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/sortdata-${width}-${n}.png` }); } };
    await t.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    await shot("start");
    await press(/^A comment in the margin/);
    await press(/^Any AI tool/);
    await expect(status).toContainText("Done.");

    await press("Next job");
    await expect(t.getByRole("heading", { name: /missed appointments/ })).toBeFocused();
    await press(/^The approved tool/);
    await expect(status).toContainText("Patients' names and phone numbers went in");
    await shot("went-out");
    await clean(page);
    await press(/^Ask Privacy or HR first/);
    await expect(status).toContainText("too late");
    await press(/^One line for each appointment/);
    await press(/^Patients' names/);
    await press(/^Notes on why/);
    await expect(status).toBeEmpty();
    await press(/^The approved tool/);
    await expect(status).toContainText("It only needed totals");

    await press("Next job");
    await press(/^Line 40/);
    await press(/^The approved tool/);
    await press("Next job");
    await press(/^The approved tool/);
    await expect(status).toContainText("before HR had agreed");
    await press(/^Ask Privacy or HR first/);
    await expect(status).toContainText("All four jobs are done.");
    await shot("done");
    await clean(page);
  });
}
