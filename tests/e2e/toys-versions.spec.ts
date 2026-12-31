import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Which version would you take further?" (P3.5): look, lose with the demo favorite, then win with two versions, by keyboard.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`versions: look, lose, win twice (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/p3-prototyping-to-learn/04-is-it-good-enough");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Which version would you take further?", exact: true });
    const status = t.locator(".versions-say");
    const head = t.getByRole("heading", { level: 4 });
    const press = (name: string | RegExp) => t.getByRole("button", { name }).press("Enter");
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(400); await t.screenshot({ path: `${SHOTS}/versions-${width}-${n}.png` }); } };
    const morning = async () => {
      await press("Give it to Esme");
      for (const title of ["didn't reach Outlook", "Alexander arrives", "bad back", "11:30s"]) {
        await expect(head).toContainText(title);
        await expect(head).toBeFocused();
        await press(/^(Next|See how the morning went)$/);
      }
      await expect(head).toBeFocused();
    };

    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    await t.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700); // the step fades in
    await shot("start");
    // On the packed day, the two names in the timeline look the same.
    await press("Timeline, a packed day");
    const names = t.locator("button.versions-block > span", { hasText: "Featherstone" });
    await expect(names).toHaveCount(2);
    for (const n of await names.all()) expect(await n.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
    await names.first().locator("..").press("Enter");
    await expect(status).toContainText("Alexander is still at the desk.");
    await shot("timeline-packed");
    await clean(page);
    await press("List, a packed day");
    await press("Check in Featherstone-Hughes, Alexander");
    await expect(status).toContainText("That's the right person.");
    await shot("list-packed");
    await press("List, a booking that failed");
    // The failed booking is below what fits on the screen.
    await expect(t.getByText(/Sync error 409/)).not.toBeInViewport();
    await shot("list-failed");
    await press("Up next, a booking that failed");
    await t.getByRole("button", { name: "Try again" }).press("Enter");
    await expect(t.getByText("✓ Copied to Outlook")).toBeVisible();
    await shot("next-failed");
    await press("Timeline, on a phone");
    await shot("timeline-phone");
    await clean(page);
    // That was the last look. The quiet day and anything already opened still work.
    await expect(t.getByText("0 looks left")).toBeVisible();
    await press("Up next, on a phone");
    await expect(status).toContainText("You've used all your looks.");
    await press("List, a packed day, seen");
    await press("Timeline, a quiet day, free");

    await press("Take the Timeline further");
    await expect(head).toBeFocused();
    await press("Make the blocks tall enough for the whole name");
    await shot("timeline-change");
    await press(/Put a booking that isn't in Outlook at the top/);
    await press("Add an AI summary of the day at the top");
    await expect(status).toContainText("only time for 2 changes");
    await clean(page);
    await morning();
    await expect(head).toContainText("needed three changes");
    await shot("lost");
    await clean(page);

    // The list with two extras: nothing that matters has changed.
    await press("Pick another version");
    await press("List, a quiet day, free");
    await press("Take the List further");
    await press("Add an AI summary of the day at the top");
    await press("Add a pop-up whenever something changes");
    await shot("list-extras");
    await clean(page);
    await morning();
    await expect(head).toContainText("The List isn't ready");
    await shot("lost-extras");
    await press("Change something else");
    await press("Add an AI summary of the day at the top");
    await press("Add a pop-up whenever something changes");
    await press(/Put a booking that isn't in Outlook at the top/);
    await press("Add a line for each free time");
    await expect(t.getByText("Free", { exact: true }).first()).toBeInViewport(); // the preview goes to what you changed
    await shot("list-change");
    await press("Give it to Esme");
    await shot("monday");
    await press("Next");
    await press("Next");
    await press("Next");
    await shot("monday-phone");
    await press("See how the morning went");
    await expect(head).toContainText("The List is good enough");
    await shot("won");
    await clean(page);

    await press("Pick another version");
    await press("Up next, a quiet day, free");
    await press("Take Up next further");
    await press("Show the whole day under the next patient");
    await press("Take out the timer that moves the card on by itself");
    await morning();
    await expect(head).toContainText("Up next is good enough");
    await press("Start over");
    await expect(t.getByText("5 looks left")).toBeVisible();
    await expect(head).toBeFocused();
  });
}
