import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// U4.1 and U4.2, by keyboard, on a phone and a desktop: the bills page, the repair, and the ticket machine.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  await page.evaluate(() => scrollTo(0, 0)); // The sticky bar can cover part of a button, and axe then calls the button too small.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

async function open(page: Page, width: number, lesson: string) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`/m/u4-build-with-ai/${lesson}`);
  await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
  return async (n: string, name: string, role: "region" | "figure" = "region") => {
    if (!SHOTS) return;
    await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" });
    const t = page.getByRole(role, { name, exact: true });
    await t.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await t.screenshot({ path: `${SHOTS}/${width}-${n}.png` });
  };
}

for (const width of [1280, 390]) {
  test(`U4.1: the bills page needs the four facts, and June (${width}px)`, async ({ page }) => {
    const shot = await open(page, width, "01-make-something-youll-use");
    const NAME = "Get the bills page right";
    const t = page.getByRole("region", { name: NAME, exact: true });
    const tell = (name: RegExp) => t.getByRole("checkbox", { name }).press("Space");
    const status = t.getByRole("status");
    await shot("fridge-1", NAME);

    // Telling it how to work uses up the lines and changes nobody's amount.
    await tell(/modern/);
    await tell(/Double-check/);
    await expect(status).toContainText("nothing changed");
    await tell(/formula/);
    await tell(/big room/);
    await expect(t.getByRole("checkbox", { name: /Kit buys/ })).toBeDisabled();
    await expect(status).toContainText("Take back one");
    await shot("fridge-2-full", NAME);
    await clean(page);
    for (const n of [/modern/, /Double-check/, /formula/]) await tell(n);

    await tell(/Kit buys/);
    await tell(/fridge/);
    await expect(status).toContainText("Now try June");
    await t.getByRole("radio", { name: "June" }).press("Space");
    await expect(t.getByText("I was away all June", { exact: false })).toBeVisible();
    await tell(/away all month/);
    await expect(t.getByText("The math was right from the start.", { exact: false })).toBeVisible();
    await shot("fridge-3-done", NAME);

    const r = page.getByRole("region", { name: "Say what went wrong in July", exact: true });
    await r.getByRole("radio", { name: /rent to \$1,880/ }).press("Space");
    await expect(r.getByText("Right", { exact: true })).toHaveCount(1);
    await r.getByRole("radio", { name: /between the four of us/ }).press("Space");
    await expect(r.getByText("Right", { exact: true })).toHaveCount(2);
    await shot("repair", "Say what went wrong in July");
    await shot("fig-brings", "You bring the facts, and the agent works out how", "figure");
    await clean(page);
  });

  test(`U4.2: three faults in the ticket machine (${width}px)`, async ({ page }) => {
    const shot = await open(page, width, "02-have-it-prove-it-works");
    const NAME = "Test the ticket machine";
    const t = page.getByRole("region", { name: NAME, exact: true });
    const press = (name: string | RegExp, times = 1) => Promise.resolve().then(async () => { for (let i = 0; i < times; i++) await t.getByRole("button", { name }).press("Enter"); });
    const wrong = () => press("That price is wrong");
    const status = t.getByRole("status");

    // The agent's own case is right, and saying otherwise gets you nowhere.
    await press("Add: Adult", 2);
    await press("Add: Child, 5 to 15", 2);
    await wrong();
    await expect(status).toContainText("The machine is right about this one");
    await shot("pool-1", NAME);
    await press("Add: Child, 5 to 15");
    await wrong();
    await expect(status).toContainText("You found one. The board gives $18");
    await press("Take off: Adult");
    await wrong();
    await expect(t.getByText("When somebody left the group", { exact: false })).toBeVisible();
    await press(/Ask the agent what/);
    await expect(t.getByText("children under 5, more than four people", { exact: false })).toBeVisible();
    await shot("pool-2", NAME);
    await clean(page);
    await press("New group");
    await press("Add: Under 5");
    await wrong();
    await expect(t.getByText("That's all three.", { exact: false })).toBeVisible();
    await shot("pool-3", NAME);

    const FIG = "Each check finds something the others could miss";
    const fig = page.getByRole("figure", { name: FIG });
    for (let i = 1; i <= 4; i++) {
      await shot(`fig-finds-${i}`, FIG, "figure");
      await fig.getByRole("button", { name: "Next step" }).press("Enter");
    }
    await expect(fig.getByText("What's left for you")).toBeVisible();
    await shot("fig-finds-5", FIG, "figure");
    await clean(page);
  });
}
