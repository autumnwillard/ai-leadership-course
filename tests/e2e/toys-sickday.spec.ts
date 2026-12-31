import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "One sick day" (CAP.4): the loud route to a bad morning, then two good builds and a good stop, by keyboard, on a phone and a desktop, then axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`sickday: listen, try, write, then a morning in March (${width}px)`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/capstones/04-from-problem-to-spec");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const t = page.getByRole("region", { name: "One sick day", exact: true });
    const status = t.getByRole("status");
    const shot = async (n: string, what = t) => { if (SHOTS) { await page.waitForTimeout(900); await what.screenshot({ path: `${SHOTS}/sickday-${width}-${n}.png` }); } };
    const press = (name: string | RegExp) => t.getByRole("button", { name }).press("Enter");
    const hear = async (who: string) => {
      await press(new RegExp(`^(Spend a day|Read it): ${who}`));
      await expect(t.getByRole("heading", { name: new RegExp(`^${who}`) })).toBeFocused();
    };
    const pick = (group: string, name: string | RegExp) => t.getByRole("group", { name: group }).getByRole("radio", { name }).press("Space");
    const top = (name: string) => expect(t.getByRole("heading", { name })).toBeFocused();
    await t.scrollIntoViewIfNeeded();
    if (SHOTS) await page.waitForTimeout(1500); // the step fades in
    await shot("start");

    // The loud customer, the survey, the summary, and a demo.
    await hear("Brightpath's head");
    await hear("A survey");
    await hear("An AI summary");
    await expect(status).toContainText("You know something about 0 of the 12 patients. 4 of 6 days left.");
    await press("Make something");
    await top("Step 2. Make something and try it");
    await expect(t.getByRole("radio", { name: /A call list/ })).toHaveCount(0);
    await pick("What will you make?", /One button/);
    await pick("How will you try it?", /finished-looking demo/);
    await press("Try it");
    await top("One button: show a finished-looking demo");
    await press("Go on to the spec");
    await pick("What if something comes up that this spec doesn't cover?", /seems sensible/);
    await shot("bad-spec");
    await press("Give it to the agent");
    await top("A Tuesday in March, at Quarry Lane Physio");
    await expect(status).toHaveText("It's worse than what they had");
    await expect(t).toContainText("You didn't know about this, so the agent gave nobody a head start.");
    await expect(t.getByRole("link", { name: "P3.4" })).toBeVisible();
    await shot("bad");
    await press("Change the spec");
    await press("Stop the project here");
    await expect(status).toHaveText("You stop before you know what you're turning down");
    await shot("stop-early");

    // The people who do the job, their phone log and the patients, then a rough version.
    await press("Start over");
    await hear("Quarry Lane's phone log");
    await hear("Three patients");
    await hear("The same 60 messages");
    await hear("Rita");
    await expect(status).toContainText("You know something about 7 of the 12 patients. 2 of 6 days left.");
    await expect(t.getByRole("button", { name: /^Spend a day: Theo/ })).toBeEnabled();
    await shot("heard");
    await press("Make something");
    await pick("What will you make?", /A text with a link/);
    await expect(t.getByRole("radio", { name: /Do it by hand/ })).toBeDisabled();
    await pick("How will you try it?", /Act out/);
    await press("Try it");
    await expect(t).toContainText("think the text is a scam");
    await expect(status).toContainText("You've tried it for 12 of them.");
    await shot("tried");
    await press("Go on to the spec");
    await pick("Who does the front desk phone first?", /next hour/);
    await pick("What about patients who can't wait?", /offers them another physio/);
    await pick("What if somebody doesn't answer?", /After 30 minutes/);
    await pick("What if there's an interpreter booked too?", /both bookings/);
    await pick("What if something comes up that this spec doesn't cover?", /Stop and ask/);
    await press("Give it to the agent");
    await expect(status).toHaveText("Eleven out of twelve");
    await shot("nearly");
    await press("Change the spec");
    await pick("Who does the front desk phone first?", /two hours/);
    await shot("spec");
    await press("Give it to the agent");
    await expect(status).toHaveText("All twelve know, and five of them chose their own time");
    await shot("good-link");
    await clean(page);

    // A new direction that nobody has tried.
    await press("Change the spec");
    await press("Back to what you made");
    await pick("What will you make?", /A call list/);
    await press("Go on to the spec");
    await pick("Who does the front desk phone first?", /two hours/);
    await press("Give it to the agent");
    await expect(t.getByRole("status")).toHaveText("It's worse than what they had");

    // By hand, and that turns out to be enough.
    await press("Start over");
    await hear("Rita");
    await press("Make something");
    await pick("What will you make?", /A call list/);
    await pick("How will you try it?", /by hand/);
    await press("Try it");
    await expect(t).toContainText("They ask if they can keep the sheet.");
    await clean(page);
    await press("Stop the project here");
    await expect(status).toHaveText("You stop, and the clinics keep the sheet");
    await shot("good-stop");

    // Further down: ask for the messages that don't fit.
    const sixty = page.getByRole("region", { name: /Ask about the same 60/ });
    await sixty.getByRole("radio", { name: /doesn't fit/ }).press("Space");
    await expect(sixty.getByRole("status")).toContainText("Message 47");
    await shot("sixty", sixty);
    expect(errors).toEqual([]);
  });
}
