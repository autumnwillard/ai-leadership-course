import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Run a guesthouse for a day" (J5.1): the first setup, everything off, passing the email on, then both ways to win. By keyboard, on a phone and a desktop.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`guests: get the work done without giving away the codes (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/j5-risk-and-governance/01-inject-your-own-agent");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Run a guesthouse for a day", exact: true });
    const status = t.getByRole("status");
    const press = (name: string) => t.getByRole("button", { name }).press("Enter");
    const flip = (agent: string, key: string) => t.getByRole("group", { name: agent }).getByRole("switch", { name: new RegExp(key) }).press("Space");
    const pick = (job: string, who: RegExp) => t.getByRole("group", { name: job }).getByRole("radio", { name: who }).press("Space");
    const shot = async (n: string) => { if (SHOTS) { await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" }); await page.waitForTimeout(400); await t.screenshot({ path: `${SHOTS}/guests-${width}-${n}.png` }); } };

    await t.scrollIntoViewIfNeeded();
    await shot("start");
    await press("Start the day");
    await expect(t.getByRole("heading", { name: "A stranger could have had the door codes" })).toBeFocused();
    await expect(t.getByText("The codes could have got out here.")).toBeVisible();
    await shot("lost");
    await clean(page);

    // Everything off: safe, and nothing done.
    await press("Change the setup");
    for (const k of ["Read the inbox", "Open the guest book", "Send email"]) await flip("Agent 1", k);
    await press("Start the day");
    await expect(status).toContainText("nothing got done");

    // Two agents, but the whole email is passed on.
    await press("Change the setup");
    for (const k of ["Read the inbox", "Send email"]) await flip("Agent 1", k);
    for (const k of ["Open the guest book", "Send email"]) await flip("Agent 2", k);
    await pick("Send tonight's door codes", /Agent 2/);
    await pick("Move bookings", /passes each email on/);
    await press("Start the day");
    await expect(status).toContainText("Agent 1 passed it the whole email");
    await shot("passed-on");

    await press("Change the setup");
    await pick("Move bookings", /fills in a booking number/);
    await shot("setup");
    await clean(page);
    await press("Start the day");
    await expect(t.getByRole("heading", { name: "Everything's done, and the codes couldn't get out" })).toBeFocused();
    await shot("won-form");
    await clean(page);

    // The other way: you read and send.
    await press("Change the setup");
    await flip("Agent 1", "Send email");
    await flip("Agent 1", "Open the guest book");
    await flip("Agent 2", "Open the guest book");
    await flip("Agent 2", "Read the inbox");
    await pick("Answer questions", /Agent 2/);
    await pick("Send tonight's door codes", /You/);
    await pick("Move bookings", /writes the replies/);
    await expect(status).toContainText("35 minutes");
    await press("Start the day");
    await expect(status).toContainText("nothing private left without you");
    await clean(page);
    if (!SHOTS) return;
    const figure = page.getByRole("figure", { name: /Only a number and a date/ });
    await figure.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1200);
    await figure.screenshot({ path: `${SHOTS}/guests-figure-${width}.png` });
  });
}
