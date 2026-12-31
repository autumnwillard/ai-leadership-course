import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Three times the code changes" (CAP.2): blame the readers, find out what Door does, run a plan that looks good in February, then two good ones, by keyboard, then axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 150_000 });
const RUN = { timeout: 15_000 }; // the months take a few seconds

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`flood: settle why, then run six months (${width}px)`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/capstones/02-the-pr-flood");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const t = page.getByRole("region", { name: "Why everybody is waiting", exact: true });
    const shot = async (n: string, what = t) => { if (SHOTS) { await page.waitForTimeout(500); await what.screenshot({ path: `${SHOTS}/flood-${width}-${n}.png` }); } };
    const press = (name: string | RegExp) => t.getByRole("button", { name }).press("Enter");
    const read = async (name: string) => {
      await t.locator(".desk-files").getByRole("button", { name }).press("Enter");
      await expect(t.getByRole("heading", { name })).toBeFocused();
      if (SHOTS) await shot(`doc-${name.replace(/\W+/g, "-")}`, t.locator(".desk-doc"));
    };
    const pin = async (text: string) => {
      const b = t.locator(".desk-doc").getByRole("button", { name: text });
      await b.press("Enter");
      await expect(b).toHaveAttribute("aria-pressed", "true");
    };
    const proves = (text: string, point: string) => t.getByRole("group", { name: `This shows: ${text}` }).getByRole("button", { name: point, exact: true }).press("Enter");
    const choose = (name: string | RegExp) => t.getByRole("radio", { name }).press("Space");
    const top = (name: string) => expect(t.getByRole("heading", { name })).toBeFocused();
    await t.scrollIntoViewIfNeeded();
    if (SHOTS) await page.waitForTimeout(1500); // the step fades in
    await shot("start");

    // What everybody says: lots of changes, too few readers.
    await expect(t.getByRole("button", { name: "See Odile" })).toBeDisabled();
    await read("Anders's report on AI");
    await pin("sent in 720 changes");
    await read("The changes that are waiting");
    await expect(t.getByRole("status")).toContainText("New on your desk: Ten changes that were sent back, A visit to the Door team.");
    await pin("a change waits six days");
    await pin("Every team has two readers");
    await press("See Odile");
    await top("Odile has two questions");
    await choose(/^Yes\. We make three times/);
    await choose(/too few people to read/);
    await proves("The company sent in 720", "Shows whether AI is working");
    await press("Answer Odile");
    await expect(t.getByRole("status")).toContainText("0 of 2 settled.");
    await expect(t.getByRole("status")).toContainText("Is that three times?");
    await expect(t.getByRole("status")).toContainText("Why does nothing wait there?");
    await shot("doubts");

    // Six hours left: look at the teams, at what came back, and at Door.
    await press("Back to the desk (6 hours left)");
    await read("What theaters got");
    await pin("The Door team finished 32");
    await read("Ten changes that were sent back");
    await pin("In 8 of the 10");
    await read("A visit to the Door team");
    await pin("Door's agents try each change");
    await shot("desk");
    await press("See Odile");
    await choose(/For one team it is/);
    await choose(/Nobody tries a change/);
    await proves("The Door team finished 32", "Shows whether AI is working");
    await proves("In 8 of the 10", "Backs up my reason");
    await press("Answer Odile");
    await expect(t.getByRole("status")).toContainText("1 of 2 settled.");
    await proves("Door's agents try each change", "Backs up my reason, too");
    await shot("settle");
    await press("Answer Odile");
    await top("Plan the next six months");
    await shot("plan");

    // More readers look like a success in February.
    await choose(/Four people on each/);
    await press("Run January and February");
    await top("January and February");
    if (SHOTS) { await page.waitForTimeout(1200); await t.screenshot({ path: `${SHOTS}/flood-${width}-moving.png` }); }
    await expect(t.getByRole("status")).toContainText("Theaters got 66 things in February. But 13 releases broke something.", RUN);
    await press("Go on with this plan");
    await expect(t.getByRole("status")).toContainText("More people read the same changes twice", RUN);
    await expect(t.getByRole("link", { name: "L1.2" })).toBeVisible();
    await shot("bad");
    await clean(page);

    // Build, start less, and go on when February looks bad.
    await press("Go back to January");
    await choose(/Two people on each team/);
    await choose(/practice theater/);
    await choose(/nobody there has more than two/);
    await press("Run January and February");
    await expect(t.getByRole("status")).toContainText("so it's got worse", RUN);
    await shot("february");
    await press("Change the plan");
    await top("Change the plan from March");
    await choose(/The engineer tries it in the app/);
    await expect(t.getByText("The practice theaters won't be finished.")).toBeVisible();
    await choose(/practice theater/);
    await press("Run March to June");
    await expect(t.getByRole("status")).toContainText("Two hard months, and then it works", RUN);
    await expect(t.getByRole("status")).toContainText("$69,000");
    await shot("build");

    await press("Go back to January");
    await choose(/The engineer tries it in the app/);
    await choose(/As much as they like/);
    await press("Run January and February");
    await expect(t.getByRole("status")).toContainText("Theaters got 67 things", RUN);
    await press("Go on with this plan");
    await expect(t.getByRole("status")).toContainText("Fewer changes, and they work", RUN);
    await shot("hand");

    // Further down: how much reading it takes when changes come back.
    const ten = page.getByRole("figure", { name: /The more changes come back/ });
    await expect(ten.getByRole("status")).toContainText("25 times");
    await shot("ten", ten);
    for (let i = 0; i < 5; i++) await ten.getByRole("slider").press("ArrowLeft");
    await expect(ten.getByRole("status")).toContainText("11 times");
    await clean(page);
    await press("Start the case over");
    await expect(t.getByText("8 hours left")).toBeVisible();
    await read("A week with an AI reviewer");
    for (const d of ["Imre's bill, by team", "What the 720 changes were", "The eight releases that broke something", "The changes that are waiting"]) await read(d);
    await read("A day next to Sven, who reads for Seats");
    await clean(page);
    expect(errors).toEqual([]);
  });
}
