import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// E3.3's two toys, by keyboard, on a phone and a desktop: "Sort the changes…" (too slow, hurt, two good endings) and "Let two good changes out".
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

async function open(page: Page, width: number, name: string) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/m/e3-review-quality-and-security/03-risk-classified-review-lanes");
  await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
  const t = page.getByRole("region", { name, exact: true });
  const shot = async (n: string) => {
    if (!SHOTS) return;
    await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" });
    await page.waitForTimeout(1500);
    await t.screenshot({ path: `${SHOTS}/${width}-${n}.png` });
  };
  return { t, shot };
}

for (const width of [1280, 390]) {
  test(`parcels: slow, hurt, and two good endings (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Sort the changes before anybody reads them");
    const status = t.getByRole("status");
    const press = (name: string) => t.getByRole("button", { name, exact: true }).press("Enter");
    const send = async (rule: string | RegExp, lane: "Checks only" | "AI reviewer" | "A person") => {
      const group = t.getByRole("radiogroup", { name: rule });
      await group.getByRole("radio", { name: lane }).press("Space");
      await expect(group.getByRole("radio", { name: lane })).toBeChecked();
    };
    const next = t.getByRole("heading", { name: "Next month, with your rules on" });

    await expect(status).toContainText("46.25 of 30 hours");
    await shot("parcels-1-start");
    await press("Turn them on for next month");
    await expect(next).toBeFocused();
    await expect(t.getByRole("heading", { name: "Your engineers ran out of hours" })).toBeVisible();
    await press("Change your rules");

    // The arrow keys walk along the board.
    await t.locator("[data-id][tabindex='0']").focus();
    await page.keyboard.press("ArrowRight");
    await expect(t.locator("[data-id]:focus")).toHaveAttribute("aria-pressed", "true");

    // A list of the dangerous places, without the one that's new.
    await send("Everything else", "AI reviewer");
    await expect(status).toContainText("“Turn off sign-in while we test” goes to the AI reviewer");
    for (const c of ["Payments", "Door codes", "Settings file", "Saved records"]) await press(c);
    await expect(status).toContainText("goes to a person");
    await press("Turn them on for next month");
    await expect(t.getByRole("heading", { name: "Something got out that you can't take back" })).toBeVisible();
    await expect(t.getByText("You had no cameras last month, so none").first()).toBeVisible();
    await shot("parcels-2-hurt");
    await clean(page);

    await press("Change your rules");
    await press("A brand-new part");
    await press("Turn them on for next month");
    await expect(t.getByRole("heading", { name: "The rules held, and no person read most of the code" })).toBeVisible();
    await shot("parcels-3-light");

    await press("Start over");
    for (const [chip, rule] of [["Only words", /only changes words/], ["Only tests", /only adds tests/], ["Only a rename", /renamed something/], ["Only looks", /how a screen looks/]] as const) {
      await press(chip);
      await send(rule, "Checks only");
    }
    await press("Newer outside code");
    await send(/outside code/, "AI reviewer");
    await press("Payments");
    await expect(status).toContainText("30 of 30 hours");
    await expect(t.getByRole("button", { name: "Door codes", exact: true })).toBeDisabled(); // six rules is the limit
    await shot("parcels-4-rules");
    await clean(page);
    await press("Turn them on for next month");
    await expect(t.getByRole("heading", { name: "The rules held, and your engineers read a lot" })).toBeVisible();
    await shot("parcels-5-careful");
    await clean(page);

    await press("Change your rules");
    await press("Remove the rule for Payments");
    await expect(t.getByRole("button", { name: "Payments", exact: true })).toBeFocused();
  });

  test(`overlap: one, the other, both (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Let two good changes out");
    const longer = t.getByRole("checkbox", { name: /four days/ });
    const sooner = t.getByRole("checkbox", { name: /two days/ });
    await longer.press("Space");
    await expect(t.getByRole("status")).toContainText("Ana has until Thursday now");
    await longer.press("Space");
    await sooner.press("Space");
    await expect(t.getByRole("status")).toContainText("in use again from Wednesday");
    await longer.press("Space");
    await expect(t.getByRole("status")).toContainText("nobody read the two together");
    await shot("overlap-both");
    await clean(page);
  });
}
