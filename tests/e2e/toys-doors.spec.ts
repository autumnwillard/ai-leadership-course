import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// E3.1's two toys, by keyboard, on a phone and a desktop: "Three doors, four weeks" (stuck, broken, and both good endings) and "Ten comments on one small change".
const SHOTS = process.env.SHOT_DIR;
const LESSON = "/m/e3-review-quality-and-security/01-when-pr-volume-triples";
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

const AI = "Have an AI reviewer read first", SMALL = "Let each change do one thing", FEWER = "Start only what somebody asked for", MORE = "Rent more computers for the tests";
const FLAKY = "Repair the tests that fail at random", LINE = "Put changes in one at a time", SKIP = "Stop reading, and trust the tests", NONE = "Change nothing this week";

for (const width of [1280, 390]) {
  test(`doors: stuck, broken, everything through, and fewer (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Three doors, four weeks");
    const status = t.getByRole("status");
    const press = (name: string) => t.getByRole("button", { name, exact: true }).press("Enter");
    async function weeks(fixes: string[]) {
      for (const [w, f] of fixes.entries()) {
        await expect(t.getByRole("heading", { name: `Week ${w + 1} of 4` })).toBeVisible();
        await t.getByRole("radio", { name: new RegExp(`^${f}`) }).press("Space");
        await press("See the end of the week");
        await expect(status).toContainText(`${f}:`);
      }
    }
    const ends = async (name: string) => expect(t.getByRole("heading", { name })).toBeFocused();

    await expect(t.getByRole("button", { name: "See the end of the week" })).toBeDisabled();
    await shot("doors-1-start");
    const look = t.getByRole("button", { name: "Look closer at the changes waiting to be read" });
    await look.press("Enter");
    await expect(look).toHaveAttribute("aria-pressed", "true");
    await expect(t.getByText("An agent suggested it.")).toBeVisible();
    await shot("doors-2-look");

    await weeks([AI]);
    await expect(status).toContainText("now at the tests");
    await shot("doors-3-moved");
    await clean(page);
    for (const [w, f] of [MORE, SMALL, NONE].entries()) {
      await expect(t.getByRole("heading", { name: `Week ${w + 2} of 4` })).toBeFocused();
      await t.getByRole("radio", { name: new RegExp(`^${f}`) }).press("Space");
      await press("See the end of the week");
    }
    await ends("Clinics are still waiting");
    await expect(t.getByText("running the same tests again")).toBeVisible();
    await shot("doors-4-stuck");
    await clean(page);

    await press("Try another way");
    await weeks([SKIP, FLAKY, LINE, SMALL]);
    await ends("Three changes a day break something");
    await shot("doors-5-broke");

    await press("Try another way");
    await weeks([AI, FLAKY, LINE, SMALL]);
    await ends("It works, and most of what the agents make gets through");
    await shot("doors-6-all");

    await press("Try another way");
    await weeks([FEWER, FLAKY, SMALL]);
    await ends("It works, because you make fewer changes");
    await expect(t.getByText("It took 3 weeks.")).toBeVisible();
    await shot("doors-7-fewer");
    await clean(page);
  });

  test(`remarks: skip them all, then find the one (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Ten comments on one small change");
    const press = (name: string) => t.getByRole("button", { name, exact: true }).press("Enter");
    async function answer(fix: number[]) {
      for (let i = 1; i <= 10; i++) {
        await expect(t.getByRole("heading", { name: `Comment ${i} of 10` })).toBeVisible();
        await press(fix.includes(i) ? "Have it fixed" : "Skip it");
      }
    }
    await shot("remarks-1-start");
    await answer([3]);
    await expect(t.getByRole("heading", { name: "The one that mattered got past you" })).toBeFocused();
    await expect(t.getByRole("status")).toContainText("Comment 3 was wrong");
    await shot("remarks-2-missed");
    await clean(page);

    await press("Start over");
    await expect(t.getByRole("button", { name: "Have it fixed" })).toBeFocused();
    await answer([7]);
    await expect(t.getByRole("heading", { name: "You found the one that mattered" })).toBeFocused();
    await expect(t.getByRole("status")).toContainText("spent 20 minutes");
    await press("Show the change to Sam in Support");
    await expect(t.getByText("We tried this in May")).toBeVisible();
    await shot("remarks-3-found");
    await clean(page);
  });
}
