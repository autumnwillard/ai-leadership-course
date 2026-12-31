import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// L1.3's two toys, by keyboard, on a phone and a desktop: "Get Jordan the same brief" and "Keep six teams on one setup".
const SHOTS = process.env.SHOT_DIR;
const LESSON = "/m/l1-leading-adoption/03-share-a-good-setup";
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
    await page.waitForTimeout(1000);
    await t.screenshot({ path: `${SHOTS}/${width}-${n}.png` });
  };
  return { t, shot };
}

for (const width of [1280, 390]) {
  test(`habit: share too much, then just enough (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Get Jordan the same brief");
    const status = t.getByRole("status");
    const flip = (row: RegExp) => t.getByRole("checkbox", { name: row }).press("Space");
    await expect(status).toContainText("Jordan offers them more seats");
    await shot("habit-1-start");
    for (const row of [/world-class/, /renewed/, /test logins/, /skip the explanations/, /two newest/]) await flip(row);
    await expect(status).toContainText("not all of the facts");
    await shot("habit-2-all");
    await flip(/skip the explanations/);
    await expect(status).toContainText("one line does nothing");
    await flip(/world-class/);
    await expect(status).toContainText("Jordan is ready for the call");
    await shot("habit-3-ready");
    await clean(page);
  });

  test(`strands: copies, approval, and two good half-years (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Keep six teams on one setup");
    const pick = (group: string, option: RegExp) => t.getByRole("group", { name: group }).getByRole("radio", { name: option }).press("Space");
    const press = (name: string) => t.getByRole("button", { name }).press("Enter");
    async function months(from = 1, to = 6) {
      for (let m = from; m <= to; m++) {
        await press(m === 1 ? "Start month 1" : "Next month");
        if (m < 6) await expect(t.getByRole("heading", { name: `Month ${m} of 6` })).toBeFocused();
      }
    }
    await shot("strands-1-start");
    await months(1, 3);
    await expect(t.getByRole("img", { name: /After month 3: 6 on copies of their own/ })).toBeVisible();
    await months(4);
    await expect(t.getByRole("heading", { name: "Six setups that used to be one" })).toBeFocused();
    await shot("strands-2-copies");
    await clean(page);

    // Going back a month brings back that month's choices.
    await press("Go back a month");
    await expect(t.getByRole("heading", { name: "Month 5 of 6" })).toBeFocused();
    await press("Next month");

    await press("Try another half-year");
    await pick("How do teams get it?", /shared folder/);
    await months(1, 3);
    await shot("strands-2b-folder");
    for (let i = 0; i < 3; i++) await press("Go back a month");
    await pick("How do teams get it?", /It updates itself/);
    await pick("Who looks after it?", /Two people/);
    await pick("Who gets a change first?", /All six teams/);
    await pick("What goes in?", /What most teams need/);
    await months();
    await expect(t.getByRole("heading", { name: "The repair was waiting for six teams" })).toBeFocused();
    await shot("strands-3-waited");

    await press("Try another half-year");
    await pick("Who gets a change first?", /One team/);
    await months();
    await expect(t.getByRole("heading", { name: "Six teams, one setup" })).toBeFocused();
    await expect(t.getByRole("status")).toContainText("You did it.");
    await shot("strands-4-all");

    await press("Try another half-year");
    await pick("Who gets a change first?", /Everybody at once/);
    await pick("What goes in?", /Nothing new/);
    await months();
    await expect(t.getByRole("heading", { name: "A small setup that lasted" })).toBeFocused();
    await shot("strands-5-small");
    await clean(page);
  });
}
