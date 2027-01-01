import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { OTHER_AGENTS, THINGS } from "../../lib/other-agents";

// Labs for people who don't use Claude Code in a terminal: the disclosure in the setup, and the section at the end of /labs.
const SHOTS = process.env.SHOT_DIR;

async function clean(page: Page) {
  // Next drops the page title for a moment while it refreshes, so scan again if that's when we looked.
  await expect(async () => {
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  }).toPass({ timeout: 20_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

async function shot(page: Page, on: Locator, name: string) {
  if (!SHOTS) return;
  await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
  await on.screenshot({ path: `${SHOTS}/${name}.png` });
}

test.beforeEach(({}) => test.slow()); // first compiles under `next dev`

for (const width of [1280, 390]) {
  test(`a lab for any agent has a setup for other agents (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/e3-review-quality-and-security/02-compile-a-review-comment");
    await page.waitForLoadState("networkidle");
    const lab = page.getByRole("region", { name: "Turn a repeated review comment into a check", exact: true });
    await expect(lab.getByText("Any agent", { exact: true })).toBeVisible();
    const box = lab.locator("details.lab-other");
    const summary = box.locator("summary");
    const command = box.getByRole("region", { name: "Copy the folder · shell" });
    await expect(summary).toHaveText("Using a desktop app, or a different agent?");
    await expect(command).toBeHidden();

    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(command).toBeVisible();
    await expect(command).toContainText("> AGENTS.md");
    await expect(command).not.toContainText("claude --");
    await expect(box).toContainText("answer-set.json");
    await shot(page, box, `lab-${width}`);
    await clean(page);

    // Everything in it can be reached by keyboard, in order, and the last stop leads to the table.
    await page.keyboard.press("Tab");
    await expect(box.getByRole("button", { name: "Copy Copy the folder · shell" })).toBeFocused();
    const link = box.getByRole("link", { name: "What these things are called in other agents" });
    for (let i = 0; i < 3 && !(await link.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
    await summary.focus();
    await page.keyboard.press("Space");
    await expect(command).toBeHidden();
    await page.keyboard.press("Space");
    await link.press("Enter");
    await expect(page).toHaveURL(/\/labs#other-agents$/);
    await expect(page.getByRole("heading", { name: "Using a different agent" })).toBeInViewport({ timeout: 30_000 });
  });

  test(`/labs says what things are called in other agents (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/labs");
    await page.waitForLoadState("networkidle");
    await page.getByRole("link", { name: "many of them work in other agents too" }).press("Enter");
    const section = page.getByRole("region", { name: "Using a different agent", exact: true });
    await expect(section.getByRole("heading", { level: 2 })).toBeInViewport();
    for (const a of OTHER_AGENTS) {
      const block = section.getByRole("region", { name: a.name, exact: true });
      await expect(block.getByRole("term")).toHaveText(THINGS.map((t) => t.label));
      await expect(block.getByRole("definition")).toHaveCount(THINGS.length);
    }
    // After the jump, Tab goes to the first link in the section, then through the others.
    for (const a of OTHER_AGENTS) {
      await page.keyboard.press("Tab");
      const link = section.getByRole("link", { name: `Instructions for ${a.name}` });
      await expect(link).toBeFocused();
      await expect(link).toHaveAttribute("href", a.docs);
    }
    await shot(page, section, `section-${width}`);
    await clean(page);
  });
}

test("a lab without notes doesn't make an empty AGENTS.md, and one that needs a terminal says what carries over", async ({ page }) => {
  await page.goto("/m/e2-team-workflows-that-work/02-the-repo-is-the-interface");
  const box = page.locator("details.lab-other");
  await box.locator("summary").click();
  await expect(box.getByRole("region", { name: "Copy the folder · shell" })).not.toContainText("AGENTS.md");
  await expect(box).not.toContainText("saves a copy");

  await page.goto("/m/j2-tools-vendors-and-hype/04-your-personal-eval-set");
  await expect(page.getByText("If you use a different agent:")).toBeVisible();
  await expect(page.locator("details.lab-other")).toHaveCount(0);
});
