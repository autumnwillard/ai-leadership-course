import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Seven ideas, and an hour with a lawyer" (J5.4): start everything, ask about everything, then plan it well. By keyboard, on a phone and a desktop.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

const IDEAS = ["Decide who can pay monthly", "Turn on call notes in France", "Have an agent attack our app", "Put “Kate” on the website", "Fill canceled appointments", "Draft our help pages", "Sell waiting room posters"];
const LABELS = ["Start it", "Change it", "Ask Amara"];

for (const width of [1280, 390]) {
  test(`legalplan: choose what to ask a lawyer about (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/j5-risk-and-governance/04-regulation");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Seven ideas, and an hour with a lawyer", exact: true });
    const press = (name: string) => t.getByRole("button", { name }).press("Enter");
    const shot = async (n: string) => { if (SHOTS) { await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" }); await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/legalplan-${width}-${n}.png` }); } };
    /** One of s, c or a for each idea, chosen with the keyboard. */
    const choose = async (plan: string) => {
      for (const [i, c] of [...plan].entries()) {
        const radio = t.getByRole("radiogroup", { name: IDEAS[i] }).getByRole("radio", { name: LABELS["sca".indexOf(c)] });
        await radio.press("Space");
        await expect(radio).toBeChecked();
      }
    };

    await t.scrollIntoViewIfNeeded();
    await shot("start");
    await expect(t.getByRole("button", { name: "Run the quarter" })).toBeDisabled();
    await choose("sssssss");
    await press("Run the quarter");
    await expect(t.getByRole("heading", { name: "Thirteen weeks later" })).toBeFocused();
    await expect(t.getByRole("status")).toContainText("You had to stop 5 ideas");
    await expect(t.getByText("Ready in week 5, stopped in week 9")).toBeVisible();
    await shot("lost");
    await clean(page);

    await press("Change the plan");
    await choose("aaaaaaa");
    await expect(t.getByRole("status")).toContainText("more than three");
    await clean(page);
    await press("Run the quarter");
    await expect(t.getByRole("status")).toContainText("You waited six weeks");

    // Too careful, then the smaller plan, then the full one.
    await press("Change the plan");
    await choose("acccccc");
    await press("Run the quarter");
    await expect(t.getByRole("status")).toContainText("good work was held up");
    await press("Change the plan");
    await choose("acsccsc");
    await press("Run the quarter");
    await expect(t.getByRole("status")).toContainText("A safe quarter, with smaller ideas");
    await press("Start over");
    await expect(t.getByRole("heading", { name: "Next quarter's ideas" })).toBeFocused();
    await choose("aascasc");
    await shot("planned");
    await press("Run the quarter");
    await expect(t.getByRole("status")).toContainText("nothing had to be stopped");
    await shot("won");
    await clean(page);

    const figure = page.getByRole("figure", { name: /can hide a gap/ });
    await expect(figure).toContainText("40 of 100");
    await figure.getByRole("radio", { name: "By age" }).press("Space");
    await expect(figure).toContainText("6 of 40 were offered a slot, or 15%");
    await clean(page);
    if (!SHOTS) return;
    await figure.scrollIntoViewIfNeeded();
    await figure.screenshot({ path: `${SHOTS}/legalplan-figure-${width}.png` });
  });
}
