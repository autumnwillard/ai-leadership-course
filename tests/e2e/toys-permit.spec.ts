import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Agree on terms with Wes" (J5.2): accept everything, ask for too much, then agree on terms that work. By keyboard, on a phone and a desktop.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`permit: agree on terms, then see a bad night (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/j5-risk-and-governance/02-permissions-and-sandboxing-you-should-demand");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Agree on terms with Wes", exact: true });
    const press = (name: string | RegExp) => t.getByRole("button", { name }).press("Enter");
    const shot = async (n: string) => { if (SHOTS) { await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" }); await page.waitForTimeout(900); await t.screenshot({ path: `${SHOTS}/permit-${width}-${n}.png` }); } };
    const talk = async (...says: RegExp[]) => { for (const [i, s] of says.entries()) { await press(s); await press(i === says.length - 1 ? "Read the whole request" : "Next line"); } };

    await t.scrollIntoViewIfNeeded();
    await shot("start");
    await talk(...Array<RegExp>(6).fill(/fine as it is/));
    await press("Say yes on these terms");
    await expect(t.getByRole("heading", { name: "A stranger has Wes's passwords" })).toBeFocused();
    await expect(t.getByText("Deleted bugs don't come back")).toBeVisible();
    await shot("lost");
    await clean(page);

    // Ask first, then ask for everything: it takes longer than Wes has.
    await press("Talk to Wes again");
    await press(/what could it still do/);
    await expect(t.getByRole("status")).toContainText("Edit, move, delete");
    await expect(t.getByRole("heading", { name: "What it can change" })).toBeFocused();
    await shot("asked");
    await clean(page);
    await talk(/switch every other tool off/, /account of its own/, /company that makes our tracker/, /closed-off machine/, /have Sam in Support/, /Show Lena and me/);
    await expect(t.getByText("3 of 2 days")).toBeVisible();
    await press("Say yes on these terms");
    await expect(t.getByRole("status")).toContainText("it never ran");

    await press("Change the terms");
    await press(/Change “Where it runs/);
    await press(/fine as it is/);
    await press("Read the whole request");
    await shot("review");
    await clean(page);
    await press("Say yes on these terms");
    await expect(t.getByRole("heading", { name: "A bad night, and you were done by 9:15" })).toBeFocused();
    await expect(t.getByText("Yes, with conditions")).toBeVisible();
    await shot("won");
    await clean(page);

    // A smaller yes also works, and a no doesn't help anybody.
    await press("Change the terms");
    await press(/Change “What it can change/);
    await press(/make a list of bugs/);
    await press("Read the whole request");
    await press("Say yes on these terms");
    await expect(t.getByRole("status")).toContainText("smaller than Wes hoped");
    await press("Change the terms");
    await press("Say no");
    await expect(t.getByRole("status")).toContainText("nothing got better");
    await clean(page);

    if (!SHOTS) return;
    const figure = page.getByRole("figure", { name: /Each kind of limit/ });
    await figure.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1200);
    await figure.screenshot({ path: `${SHOTS}/permit-figure-${width}.png` });
  });
}
