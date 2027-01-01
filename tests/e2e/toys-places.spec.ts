import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

// "Where would you do it?" (U1.1): play all five jobs with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  // Next drops the page title for a moment while it refreshes, so scan again if that's when we looked.
  await expect(async () => {
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  }).toPass({ timeout: 20_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`places: pick where to do five jobs (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u1-agent-craft/01-the-agent-loop-felt");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Where would you do it?", exact: true });
    const heading = (name: string) => t.getByRole("heading", { name, exact: true });
    const go = t.getByRole("button", { name: "See how it goes" });
    const tick = async (...names: RegExp[]) => { for (const name of names) await t.getByRole("checkbox", { name }).press("Space"); };
    const enter = (b: Locator) => b.press("Enter");
    const shot = async (on: Locator, n: string) => {
      if (!SHOTS) return;
      await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
      await page.waitForTimeout(600);
      await on.screenshot({ path: `${SHOTS}/places-${width}-${n}.png` });
    };
    const chat = /^A chat/, app = /^A desktop app/, terminal = /^A terminal/;

    const figure = page.getByRole("figure", { name: /In a chat, you carry the work/ });
    await figure.scrollIntoViewIfNeeded(); // the step fades in
    await page.waitForTimeout(800);
    await shot(figure, "figure");
    await expect(go).toBeDisabled();
    await tick(chat);
    await shot(t, "pick");
    await enter(go);
    await expect(heading("Yes, only one suits this job")).toBeFocused();
    await clean(page);
    await enter(t.getByRole("button", { name: "Next job" }));
    await expect(heading("Make the recipes match")).toBeFocused();

    // One of two good answers.
    await tick(app);
    await enter(go);
    await expect(heading("That works, and so does the terminal")).toBeFocused();
    await expect(t.getByText("45 recipes in, 45 back")).toBeVisible();
    await shot(t, "two");
    await enter(t.getByRole("button", { name: "Next job" }));

    await expect(heading("Think of a title")).toBeFocused();
    await tick(chat, app, terminal);
    await enter(go);
    await expect(heading("Yes, all three suit this job")).toBeFocused();
    await enter(t.getByRole("button", { name: "Next job" }));

    await expect(heading("Get the page looking right")).toBeFocused();
    await tick(terminal);
    await enter(go);
    await expect(heading("Not quite: only one suits this job")).toBeFocused();
    await enter(t.getByRole("button", { name: "Next job" }));

    await expect(heading("Tidy new recipes at night")).toBeFocused();
    await tick(terminal);
    await enter(go);
    await shot(t, "night");
    await enter(t.getByRole("button", { name: "See all five" }));
    await expect(heading("You found every good answer for 3 of 5 jobs")).toBeFocused();
    await shot(t, "all");
    await clean(page);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/places-${width}-page.png`, fullPage: true });

    await enter(t.getByRole("button", { name: "Start again" }));
    await expect(heading("Answer a neighbor")).toBeFocused();
  });
}
