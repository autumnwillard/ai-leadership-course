import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// L1.6's two toys, by keyboard, on a phone and a desktop: "Move four jobs up in a year" and "Find a test that could say no".
const SHOTS = process.env.SHOT_DIR;
const LESSON = "/m/l1-leading-adoption/06-plan-the-stages";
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
  test(`trellis: a rushed year, and two good ones (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Move four jobs up in a year");
    const tap = async (what: string, ...jobs: string[]) => {
      for (const j of jobs) {
        const b = t.getByRole("button", { name: new RegExp(`^${what}.*: ${j},`) });
        await b.press("Enter");
        await expect(b).toHaveAttribute("aria-pressed", "true");
      }
    };
    const press = (name: string) => t.getByRole("button", { name }).press("Enter");
    const at = (name: string) => expect(t.getByRole("heading", { name })).toBeFocused();
    await shot("trellis-1-start");
    await clean(page);

    // Everything up, with nothing under it.
    await tap("Move up", "Pet pages", "Emails", "Vet visits");
    await expect(t.getByRole("status")).toContainText("nothing to hold on to");
    await expect(t.getByRole("button", { name: /^Move up.*: Who adopts/ })).toBeDisabled();
    await press("Play the spring");
    await at("The end of spring");
    await shot("trellis-2-looks-great");
    await press("Go on to summer");
    await at("Summer, quarter 2 of 4");
    await shot("trellis-3-fell");
    await tap("Move up", "Emails");
    await press("Play the summer");
    await press("Go on to fall");
    await press("Play the fall");
    await press("Play the winter");
    await at("It kept falling down");
    await shot("trellis-4-bad");
    await clean(page);

    // Going back brings back that quarter's choices.
    for (let i = 0; i < 4; i++) await press("Go back a quarter");
    await at("Spring, quarter 1 of 4");
    await expect(t.getByRole("button", { name: /^Move up.*: Emails/ })).toHaveAttribute("aria-pressed", "true");
    for (const j of ["Pet pages", "Emails", "Vet visits"]) await t.getByRole("button", { name: new RegExp(`^Move up.*: ${j}`) }).press("Enter");

    // Three jobs, part of the way.
    await tap("Build", "Pet pages", "Emails", "Vet visits");
    await press("Play the spring");
    await at("Summer, quarter 2 of 4");
    await tap("Move up", "Pet pages", "Emails", "Vet visits");
    await press("Play the summer");
    await at("Fall, quarter 3 of 4");
    await expect(t.getByRole("status")).toContainText("Emails has a cracked support");
    await shot("trellis-5-cracked");
    await tap("Repair", "Emails");
    await tap("Build", "Emails", "Pet pages");
    await press("Play the fall");
    await tap("Move up", "Emails", "Pet pages");
    await press("Play the winter");
    await at("Agents help with a lot, and it's holding");
    await shot("trellis-6-wide");

    // One job, all the way. This time the change comes in the winter.
    await press("Try another year");
    await tap("Build", "Emails", "Pet pages", "Who adopts");
    await press("Play the spring");
    await tap("Move up", "Emails", "Pet pages");
    await tap("Build", "Emails");
    await press("Play the summer");
    await tap("Move up", "Emails", "Who adopts");
    await tap("Build", "Emails");
    await press("Play the fall");
    await tap("Repair", "Emails");
    await tap("Move up", "Emails");
    await press("Play the winter");
    await at("Agents run one job, and it's holding");
    await shot("trellis-7-deep");
    await clean(page);
  });

  test(`fork: tests that always say yes, and one that doesn't (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Find a test that could say no");
    const status = t.getByRole("status");
    const limit = t.getByRole("slider");
    await expect(limit).toBeDisabled();
    await t.getByRole("radio", { name: "The last five bookings" }).press("Space");
    await expect(status).toContainText("five in a row can easily be right");
    await shot("fork-1-five");
    await t.getByRole("radio", { name: "The last 60 bookings" }).press("Space");
    await expect(status).toContainText("You'd stay in both");
    for (let i = 0; i < 3; i++) await limit.press("ArrowRight");
    await expect(status).toContainText("This test can tell them apart");
    await shot("fork-2-tells");
    await clean(page);
    for (let i = 0; i < 6; i++) await limit.press("ArrowRight");
    await expect(status).toContainText("lets the bad February through");
  });
}
