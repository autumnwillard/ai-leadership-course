import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Move the aquarium" (CAP.1): believe the reports, ask for everything, then reach two good Saturdays, by keyboard, on a phone and a desktop, then axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`aquarium: plan, follow the fragile ones, send back or keep (${width}px)`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/capstones/01-agent-run-workflow");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const t = page.getByRole("region", { name: "Move the aquarium", exact: true });
    const status = t.getByRole("status");
    const shot = async (n: string, what = t) => { if (SHOTS) { await page.waitForTimeout(600); await what.screenshot({ path: `${SHOTS}/aquarium-${width}-${n}.png` }); } };
    const press = (name: string | RegExp) => t.getByRole("button", { name }).press("Enter");
    const part = (name: string) => t.getByRole("group", { name, exact: true });
    const follow = async (name: string) => {
      await t.locator(".aqua-tanks").getByRole("button", { name }).press("Enter");
      await expect(t.getByRole("heading", { name: new RegExp(`^${name}: can wait`) })).toBeFocused();
    };
    await t.scrollIntoViewIfNeeded();
    if (SHOTS) await page.waitForTimeout(1500); // the step fades in
    await expect(t.getByText("150 minutes for you to check,")).toBeVisible();
    await shot("1-start");

    // Everything at once, and believe the reports.
    await press("Start the agents");
    await expect(t.getByRole("heading", { name: "All three agents say they're done" })).toBeFocused();
    await expect(t.getByText("All 7 kinds have a truck.")).toBeVisible();
    await press("Give the drivers the plan");
    await expect(status).toContainText("Four of the eight were in trouble on Saturday");
    await expect(t.getByText("There was one box for 42 seahorses")).toBeVisible();
    await shot("2-bad");
    await clean(page);

    // Everything in order, with proof for all of it.
    await press("Plan the afternoon again");
    await part("The trucks").getByRole("radio", { name: "After the list" }).press("Space");
    await part("The tanks").getByRole("radio", { name: "After both" }).press("Space");
    for (const p of ["The list", "The trucks", "The tanks"]) await part(p).getByRole("checkbox").press("Space");
    await expect(t.getByText("The agents finish at 6:15.")).toBeVisible();
    await press("Start the agents");
    await expect(status).toContainText("The plan wasn't ready at 6:00");
    await shot("3-late");

    // The list first, with its sources. The jellyfish stay, and the rays get a tank in time.
    await press("Plan the afternoon again");
    await part("The tanks").getByRole("radio", { name: "After the list" }).press("Space");
    for (const p of ["The trucks", "The tanks"]) await part(p).getByRole("checkbox").press("Space");
    await expect(t.getByText("75 minutes for you to check,")).toBeVisible();
    await shot("4-plan");
    await press("Start the agents");
    await follow("Jellyfish");
    await expect(t.getByText("The new jellyfish need 14 degrees.")).toBeVisible();
    await shot("5-jellies");
    await t.getByRole("checkbox", { name: /Keep here until Monday/ }).press("Space");
    await follow("Rays");
    await press(/^Send back the tanks/);
    await expect(status).toContainText("I've changed it.");
    await expect(t.getByText("ready at 10:30")).toBeVisible();
    await shot("6-checked");
    await clean(page);
    await press("Give the drivers the plan");
    await expect(status).toContainText("Seven moved on Saturday, and one on Monday");
    await expect(status).toContainText("You spent 60 minutes");
    await shot("7-one");
    await clean(page);

    // The same plan, with both of them kept back and time for the eel.
    await press("Try another way");
    await press("Start the agents");
    for (const a of ["Jellyfish", "Rays"]) {
      await follow(a);
      await t.getByRole("checkbox", { name: /Keep here until Monday/ }).press("Space");
    }
    await follow("Eel");
    await expect(t.getByRole("checkbox", { name: /Keep here until Monday/ })).toBeDisabled();
    await press(/^Send back the tanks/);
    await expect(t.getByRole("button", { name: /^Crabs/ })).toBeDisabled();
    await press("Give the drivers the plan");
    await expect(status).toContainText("Six moved on Saturday, and two on Monday");
    await expect(status).not.toContainText("The eel got out");
    await shot("8-two");
    const figure = page.getByRole("figure", { name: /Each check misses/ });
    await figure.scrollIntoViewIfNeeded();
    if (SHOTS) await page.waitForTimeout(1500);
    await shot("figure", figure);
    expect(errors).toEqual([]);
  });
}
