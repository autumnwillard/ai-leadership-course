import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Thirty minutes with Wren" (J2.1): two calls that go badly and two that don't, by keyboard, on a phone and a desktop, then axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`vendorcall: have the call, decide, and see what happens (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/j2-tools-vendors-and-hype/03-the-vendor-call");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Thirty minutes with Wren", exact: true });
    const status = t.getByRole("status");
    const press = (name: string | RegExp) => t.getByRole("button", { name }).press("Enter");
    const ask = async (topic: string, line: RegExp) => { await press(topic); await press(line); };
    const shot = async (n: string) => { if (SHOTS) { await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" }); await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/vendorcall-${width}-${n}.png` }); } };

    await t.scrollIntoViewIfNeeded();
    await shot("start");
    // An attack closes Wren up, so even a good question gets nothing until you put it right.
    await press(/Convince me/);
    await expect(t.getByRole("heading", { name: "What do you say?" })).toBeFocused();
    await expect(t.getByText("Guarded")).toBeVisible();
    await ask("Our clients' data", /Where do our clients' names go/);
    await expect(status).toContainText("I'll send you the document");
    await shot("closed");
    await press(/that came out wrong/);
    await expect(t.getByText("Talking openly")).toBeVisible();
    await ask("How well it works", /How accurate is it/);
    await press("End the call and decide");
    await press(/Sign for a year/);
    await expect(t.getByRole("heading", { name: "Clinics are finding the mistakes" })).toBeFocused();
    await shot("lost-sign");
    await clean(page);

    await press("Have the call again");
    await press(/use the time for my questions/);
    await ask("How well it works", /50 of our own old books/);
    await press(/which books wouldn't you send/);
    await expect(status).toContainText("Photos of paper diaries");
    await ask("Our clients' data", /Where do our clients' names go/);
    await press("Who does the work");
    await shot("asking");
    await clean(page);
    await press("Who does the work");
    await ask("The price", /For 60 books a month/);
    await press(/put a top price/);
    await expect(t.getByText("5 minutes left")).toBeVisible();
    await press("End the call and decide");
    await expect(t.getByText("6 of 15 right")).toBeVisible();
    await shot("decide");
    await clean(page);
    await press(/Pay for a six-week trial/);
    await expect(status).toContainText("It passed on spreadsheets and failed on paper");
    await shot("won-trial");
    await press("Decide differently");
    await press(/Sign for a year/);
    await expect(status).toContainText("start the same day");
    await clean(page);
  });
}
