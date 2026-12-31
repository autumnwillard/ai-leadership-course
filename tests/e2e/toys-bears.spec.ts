import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// E2.4's two toys, by keyboard, on a phone and a desktop: "Borrow from the famous hospital" (copy, copy nothing, two ways to win) and "Clear the piano".
const SHOTS = process.env.SHOT_DIR;
const LESSON = "/m/e2-team-workflows-that-work/04-practices-that-transfer";
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

async function open(page: Page, width: number, name: string) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(LESSON);
  await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
  const t = page.getByRole("region", { name, exact: true });
  const shot = async (n: string) => {
    if (!SHOTS) return;
    await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" });
    await t.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1300);
    await t.screenshot({ path: `${SHOTS}/${width}-${n}.png` });
  };
  return { t, shot };
}

for (const width of [1280, 390]) {
  test(`bears: copy everything, copy nothing, and two good plans (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Borrow from the famous hospital");
    const status = t.getByRole("status");
    const press = (name: string) => t.getByRole("button", { name, exact: true }).press("Enter");
    const heading = (name: string) => expect(t.getByRole("heading", { name, exact: true })).toBeFocused();
    const LOOKS = "Nobody looks over finished toys", CROWD = "Thirty more helpers", NIGHT = "Helpers work at night too", BOXES = "A box for each kind of toy";
    await shot("bears-1-start");

    await press(`Copy it ${BOXES}`);
    await heading("Week 2 of 8");
    await expect(status).toContainText("half as many toys come loose");
    await press(`Copy it ${CROWD}`);
    await expect(t.getByText("Something under it is missing.")).toBeVisible();
    await press(`Copy it ${NIGHT}`);
    await press(`Copy it ${LOOKS}`);
    await heading("A bear came back");
    await expect(status).toContainText("nothing else had taken over the job");
    await shot("bears-2-copied");
    await clean(page);

    await press("Start over");
    await heading("Week 1 of 8");
    for (let i = 0; i < 8; i++) await press("Just mend toys no change this week");
    await heading("You kept it safe, and toys kept waiting");
    await shot("bears-3-nothing");
    await press("Start over");

    for (const h of [LOOKS, CROWD, NIGHT]) await press(`Look underneath ${h}`);
    await expect(t.getByText("You can't have this")).toHaveCount(3);
    await shot("bears-4-underneath");
    async function plan(more: string) {
      await press("Do it Watch two helpers for a week");
      await press("Build it Build a pull stand");
      await expect(t.getByRole("button", { name: "Just mend toys no change this week", exact: true })).toBeDisabled();
      await press("Finish it Build a pull stand");
      await expect(status).toContainText("the bell rang for every loose eye");
      await press("Cut it to size Look over only the odd ones");
      await press(more);
      await press(`Copy it ${BOXES}`);
      for (let i = 0; i < 2; i++) await press("Just mend toys no change this week");
      await heading("Hardly any toys are waiting, and nothing came loose");
    }
    await plan("Cut it to size Take on four more helpers");
    await expect(status).toContainText("helpers' questions");
    await shot("bears-5-day");
    await clean(page);
    await press("Start over");
    await plan(`Copy it ${NIGHT}`);
    await expect(status).toContainText("You come in early every day");
  });

  test(`lid: close the shortcut, then make the right way shorter (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Clear the piano");
    const status = t.getByRole("status");
    const flip = (name: string) => t.getByRole("checkbox", { name: new RegExp(`^${name}`) }).press("Space");
    await shot("lid-1-start");
    await flip("Cover the piano");
    await flip("Put up a sign");
    await expect(status).toContainText("a cello on the floor");
    await expect(t.getByRole("checkbox", { name: /^Move the shelves/ })).toBeDisabled();
    await shot("lid-2-floor");
    await flip("Put up a sign");
    await flip("Move the shelves to the door");
    await expect(status).toContainText("It costs the pianist");
    await flip("Cover the piano");
    await flip("Paint an outline");
    await expect(status).toContainText("The piano is still free to use");
    await shot("lid-3-fixed");
    await clean(page);
  });
}
