import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Run the bad night again" (J5.2): watch it go wrong, change too much, then get through it. By keyboard, on a phone and a desktop.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`badnight: see a bad night, rewind, and limit it (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/j5-risk-and-governance/02-permissions-and-sandboxing-you-should-demand");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Run the bad night again", exact: true });
    const press = (name: string | RegExp) => t.getByRole("button", { name }).press("Enter");
    const shot = async (n: string) => { await page.waitForTimeout(1500); if (SHOTS) { await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" }); await t.screenshot({ path: `${SHOTS}/badnight-${width}-${n}.png` }); } };
    const choose = async (part: RegExp, option: RegExp) => { await press(part); await t.getByRole("radio", { name: option }).press("Space"); };

    await t.scrollIntoViewIfNeeded();
    await shot("start");
    await clean(page);
    await press("Let it run while you sleep");
    await expect(t.getByRole("heading", { name: "A stranger has Wes's passwords" })).toBeFocused();
    await expect(t.getByText("Deleted bugs don't come back")).toBeVisible();
    await shot("lost");
    await clean(page);

    // A firmer instruction and approving every step change nothing.
    await press("Rewind to the afternoon before");
    await expect(t.getByRole("heading", { name: /The afternoon before/ })).toBeFocused();
    await choose(/What it can do to a bug/, /in capitals/);
    await choose(/Where it runs/, /say yes to each step/);
    await press("Run the same night");
    await expect(t.getByText("didn't stop it")).toBeVisible();

    // A second model stops the deleting by itself. With the other limits in place, that's enough to get through the night.
    await press("Rewind to the afternoon before");
    await choose(/What it can do to a bug/, /As it was/);
    await choose(/Where it runs/, /in auto mode/);
    await press("Run the same night");
    await expect(t.getByText("the second model blocks it")).toBeVisible();
    await expect(t.getByRole("heading", { name: "A stranger has Wes's passwords" })).toBeFocused();
    await press("Rewind to the afternoon before");
    await choose(/How it connects/, /company that makes the tracker/);
    await choose(/What it tells customers/, /Sam in Support/);
    await choose(/How you stop it/, /You and Lena/);
    await press("Run the same night");
    await expect(t.getByRole("heading", { name: "Nothing is lost, and one limit is a judgment call" })).toBeFocused();
    await shot("judged");
    await clean(page);

    // Every strong change at once takes longer than there is.
    await press("Rewind to the afternoon before");
    await choose(/What it can do to a bug/, /switch its other tools off/);
    await choose(/Whose account/, /Its own account/);
    await choose(/How it connects/, /company that makes the tracker/);
    await choose(/Where it runs/, /separate machine/);
    await choose(/What it tells customers/, /Sam in Support/);
    await choose(/How you stop it/, /You and Lena/);
    await expect(t.getByRole("status")).toContainText("3 of 2 days");
    await shot("setup");
    await clean(page);
    await press("Run the same night");
    await expect(t.getByRole("status")).toContainText("never ready to run");

    await press("Rewind to the afternoon before");
    await choose(/Where it runs/, /As it was/);
    await press("Run the same night");
    await expect(t.getByRole("heading", { name: "A bad night, and you're done by 9:15" })).toBeFocused();
    await shot("won");
    await clean(page);

    // An agent that only makes a list also works, and switching it off doesn't.
    await press("Rewind to the afternoon before");
    await choose(/What it can do to a bug/, /makes a list/);
    await press("Run the same night");
    await expect(t.getByRole("status")).toContainText("the agent does less");
    await press("Rewind to the afternoon before");
    await press("Switch the agent off for good");
    await expect(t.getByRole("status")).toContainText("nothing got done");
    await press("Start over");
    await expect(t.getByRole("button", { name: "Let it run while you sleep" })).toBeVisible();

    if (!SHOTS) return;
    const figure = page.getByRole("figure", { name: /Each kind of limit/ });
    await figure.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1200);
    await figure.screenshot({ path: `${SHOTS}/badnight-figure-${width}.png` });
  });
}
