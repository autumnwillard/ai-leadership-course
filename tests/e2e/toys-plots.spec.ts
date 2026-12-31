import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// P3.1's two toys, by keyboard, on a phone and a desktop: "Thirty minutes from six people" and "When would you find out?".
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await page.waitForTimeout(500);
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`plots: words, a finished look, then two good endings (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/p3-prototyping-to-learn/00-plan-with-a-prototype");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Thirty minutes from six people", exact: true });
    const u = page.getByRole("region", { name: "When would you find out?", exact: true });
    const shot = async (n: string, on = t) => {
      if (!SHOTS) return;
      await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" });
      await page.waitForTimeout(400);
      await on.screenshot({ path: `${SHOTS}/${width}-plots-${n}.png` });
    };
    const tick = async (...names: string[]) => { for (const n of names) await t.getByRole("checkbox", { name: new RegExp(n) }).press("Space"); };
    const press = (name: string) => t.getByRole("button", { name }).press("Enter");
    const at = (name: string) => expect(t.getByRole("heading", { name })).toBeFocused();
    await shot("1-start");

    // The document alone.
    await expect(t.getByRole("button", { name: "Hold the review" })).toBeDisabled();
    await tick("14-page");
    await press("Hold the review");
    await at("What they said in the first review");
    await expect(t.getByText("Hasn't opened it")).toHaveCount(3);
    await shot("2-document");
    await clean(page);
    await press("Start building");
    await at("They agreed to words, and each saw something else");
    await shot("3-words");
    await press("Start again");

    // Finished pages get comments about colors.
    await tick("ask one neighbor", "ask everybody", "look finished", "rules|no page shows", "why");
    await press("Hold the review");
    await expect(t.getByText("Talks about how it looks")).toHaveCount(3);
    await press("Start building");
    await at("It looked finished, so nobody told you what was wrong");
    await press("Go back a step");
    await press("Go back a step");
    await at("The first review");

    // Rough ones, with one note left out.
    await tick("look finished", "ruled out");
    await expect(t.getByRole("status")).toContainText("more than they have");
    await expect(t.getByRole("button", { name: "Hold the review" })).toBeDisabled();
    await tick("ruled out");
    await press("Hold the review");
    await shot("4-pages");
    await press("Start building");
    await at("One review, and it's ready for the summer");
    await expect(t.getByRole("img")).toHaveAccessibleName("Review: 1 week. Build: 3 weeks. Put right: 1 week. Vacation starts after week 5.");
    await shot("5-once");
    await clean(page);

    // A second review for what was left out.
    await press("Go back a step");
    await press("Hold a second review");
    await at("The second review");
    await tick("ruled out");
    await press("Hold the review");
    await expect(t.getByRole("button", { name: "Hold a second review" })).toHaveCount(0);
    await press("Start building");
    await at("Two short reviews, and it's ready for the summer");
    await shot("6-twice");

    await expect(u.getByRole("status")).toContainText("week 8");
    await u.getByRole("radio", { name: "Helpers forget to come" }).press("Space");
    await expect(u.getByRole("status")).toContainText("in week 5");
    await shot("7-surprise", u);
    await clean(page);
  });
}
