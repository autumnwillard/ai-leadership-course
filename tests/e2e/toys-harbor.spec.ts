import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// J5.3's two toys, by keyboard, on a phone and a desktop: "Keep enough lights on" (all dark, everything learned, luck, a good summer) and "Would you have known?".
const SHOTS = process.env.SHOT_DIR;
const LESSON = "/m/j5-risk-and-governance/03-work-nobody-understands";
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

type Pick = "Leave it" | "Ship it" | "Ship and learn it";
const S: Pick = "Ship it", L: Pick = "Ship and learn it", O: Pick = "Leave it";

for (const width of [1280, 390]) {
  test(`harbor: dark, slow, lucky and good summers (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Keep enough lights on");
    const status = t.getByRole("status");
    const press = (name: string) => t.getByRole("button", { name }).press("Enter");
    const lit = (part: string) => t.getByRole("list", { name: "The harbor" }).getByRole("listitem").filter({ hasText: part });
    const pick = (part: string, way: Pick) => t.getByRole("radiogroup", { name: part }).getByRole("radio", { name: new RegExp(`^${way} \\d`) }).press("Space");
    const NAMES = [["Ticket prices", "Boat map", "Timetable page"], ["Refunds", "Winter plan", "Sales chart"], ["Seat counts", "Bike spaces", "Lost and found"]];
    async function weeks(picks: Pick[][]) {
      for (const [w, names] of NAMES.entries()) {
        await expect(t.getByRole("heading", { name: `Week ${w + 1} of 3` })).toBeVisible();
        for (const [i, n] of names.entries()) await pick(n, picks[w][i]);
        await press(w < 2 ? "Finish the week" : "Open for the summer");
      }
    }
    async function summer(shots?: string) {
      for (const n of [1, 2, 3]) {
        await expect(t.getByRole("heading", { name: `Summer, problem ${n} of 3` })).toBeFocused();
        if (shots && n === 2) await shot(shots);
        await press(n < 3 ? "What happens next" : "See how the summer went");
      }
    }

    await shot("harbor-1-start");
    await pick("Ticket prices", S);
    await expect(lit("Ticket prices")).toContainText("Nobody knows it");
    await pick("Ticket prices", L);
    await expect(lit("Ticket prices")).toContainText("Somebody knows it");
    await pick("Boat map", L); // too much for one week
    await expect(status).toContainText("needs 6 days");
    await expect(t.getByRole("button", { name: "Finish the week" })).toBeDisabled();
    await shot("harbor-2-over");

    await weeks([[S, S, S], [S, S, S], [S, S, S]]);
    await summer("harbor-3-trouble");
    await expect(t.getByRole("heading", { name: "You spent the summer finding out how it works" })).toBeFocused();
    await expect(status).toContainText("lost 7 days");
    await shot("harbor-4-dark");
    await clean(page);

    await press("Choose again");
    await expect(t.getByRole("heading", { name: "Week 1 of 3" })).toBeFocused();
    await weeks([[L, O, L], [L, L, O], [L, L, O]]);
    await summer();
    await expect(t.getByRole("heading", { name: "Everybody waited for the rest" })).toBeFocused();
    await expect(status).toContainText("only 6 of the nine went out");
    await shot("harbor-5-few");

    // Third summer next, so go round to the first one before relying on luck.
    await press("See another summer");
    await summer();
    await press("Choose again");
    await weeks([[L, S, S], [L, S, S], [S, S, S]]);
    await summer();
    await expect(t.getByRole("heading", { name: "It went well, and part of that was luck" })).toBeFocused();
    await expect(status).toContainText("seat counts");
    await shot("harbor-6-lucky");

    await press("Choose again");
    await weeks([[L, S, S], [L, L, O], [L, S, S]]);
    await summer();
    await expect(t.getByRole("heading", { name: "A good summer" })).toBeFocused();
    await expect(status).toContainText("you gave up the sales chart");
    await shot("harbor-7-good");
    await clean(page);
  });

  test(`late: accept the rules, then guess the evening (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Would you have known?");
    await shot("late-1-rules");
    await t.getByRole("button", { name: "Looks right, accept it" }).press("Enter");
    await expect(t.getByRole("heading", { name: "It's 8 pm" })).toBeFocused();
    await expect(t.getByText("Don't send any texts")).toHaveCount(0);
    const slider = t.getByRole("slider", { name: "When Carl gets a text" });
    await slider.press("ArrowRight");
    await slider.press("ArrowRight");
    await expect(slider).toHaveAttribute("aria-valuetext", "10:00 pm");
    await shot("late-2-guess");
    await t.getByRole("button", { name: "Let the night go by" }).press("Enter");
    await expect(t.getByRole("status")).toContainText("You said 10:00 pm.");
    await shot("late-3-ran");
    await clean(page);

    await t.getByRole("button", { name: "Start over" }).press("Enter");
    await t.getByRole("button", { name: "Looks right, accept it" }).press("Enter");
    await slider.press("End");
    await slider.press("ArrowLeft");
    await t.getByRole("button", { name: "Let the night go by" }).press("Enter");
    await expect(t.getByRole("status")).toContainText("You had it.");
  });
}
