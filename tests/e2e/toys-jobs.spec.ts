import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Plan the team's month" (P2.1): lose both ways, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`jobs: too little checking loses, too much loses, and the right mix wins (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/p2-ai-in-your-product-process/01-pick-the-process");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Plan the team's month", exact: true });
    const set = (job: string, how: string) => t.getByRole("radiogroup", { name: job }).getByRole("radio", { name: new RegExp(`^${how}`) }).press("Space");
    const run = t.getByRole("button", { name: /^Run the month/ });
    const say = t.getByRole("status");
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/jobs-${width}-${n}.png`, style: ".lsn-bar, .topbar, nextjs-portal { display: none !important; }" }); } };
    const JOBS = ["Sorting feedback", "Meeting recaps", "Weekly status update", "Release notes", "Experiment reports", "Competitor news"];

    // Sampling everything saves the most time, and lets four bad mistakes out.
    for (const job of [...JOBS, "Choosing what to build"]) await set(job, "AI, sampled");
    await run.press("Enter");
    await expect(say).toContainText("4 jobs went seriously wrong");
    await expect(run).toBeFocused();
    await expect(t.getByText("Which job will you set up first?")).toHaveCount(0);
    await shot("harm");

    // Reading everything is safe, but it doesn't save enough.
    await set("Choosing what to build", "A person");
    for (const job of JOBS) await set(job, "AI drafts");
    await run.press("Enter");
    await expect(say).toContainText("you only saved 17 h 45 min");
    await shot("slow");

    for (const job of ["Sorting feedback", "Meeting recaps", "Competitor news"]) await set(job, "AI, sampled");
    await run.press("Enter");
    await expect(say.first()).toContainText("nothing went seriously wrong");

    await t.getByRole("button", { name: "Release notes" }).press("Enter");
    await expect(say.last()).toContainText("Try another job");
    await shot("first-lost");
    await t.getByRole("button", { name: "Sorting feedback" }).press("Enter");
    await expect(say.last()).toContainText("this is a good one to start with");
    await shot("won");
    await clean(page);
  });
}
