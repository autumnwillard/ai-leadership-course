import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// U1 lessons 2–6: open every lesson, answer every check, and run axe
// with every step on the page.
const LESSONS = [
  "02-goal-a-way-to-check-it",
  "03-context-that-persists",
  "04-plan-first-then-execute",
  "05-off-the-rails",
  "06-review-output-fast",
];

const SHOTS = process.env.SHOT_DIR;

async function expectNoAxeViolations(page: Page) {
  // Next drops the title for a moment while it refreshes after a save.
  await page.waitForTimeout(500);
  await expect(page).toHaveTitle(/\S/);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const summary = results.violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
  );
  expect(summary).toEqual([]);
}

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return errors;
}

for (const slug of LESSONS) {
  test(`U1 ${slug}: steps, answer checks, axe`, async ({ page }) => {
    test.setTimeout(120_000); // every step, every check, and axe
    const errors = collectErrors(page);

    const path = `/m/u1-agent-craft/${slug}`;
    const res = await page.goto(path);
    await page.waitForLoadState("networkidle"); // hydrated, so the first click counts
    expect(res?.status()).toBe(200);
    await expect(page.getByText("Not written yet")).toHaveCount(0);

    // Every step is on the page from the start.
    const status = page.getByText(/^Step \d+ of \d+$/);
    const total = Number((await status.textContent())?.match(/of (\d+)/)?.[1]);
    expect(total).toBeGreaterThanOrEqual(5);

    // Every lesson opens with a prediction or a toy, and has at least two graded checks and a lab.
    const hasToy = slug === "03-context-that-persists";
    await expect(page.getByRole("button", { name: "Lock in prediction" })).toHaveCount(hasToy ? 0 : 1);
    const graded = page.locator("fieldset", { has: page.getByRole("button", { name: "Check answer" }) });
    const nChecks = await graded.count();
    expect(nChecks).toBeGreaterThanOrEqual(2);
    await expect(page.getByRole("region", { name: /Setup · shell/ })).toBeVisible();
    await expect(page.getByRole("region", { name: /Setup · shell/ })).toContainText("~/starboard-labs/");
    await expect(page.getByRole("region", { name: /Start over · shell/ })).toContainText("rm -rf ~/starboard-labs/");

    // Answer everything so axe also sees the feedback states.
    const predict = page.locator("fieldset", { has: page.getByRole("button", { name: "Lock in prediction" }) });
    if (!hasToy) {
      await predict.locator("label").first().click();
      await predict.getByRole("button", { name: "Lock in prediction" }).click();
      await expect(page.getByRole("heading", { name: "Here's what usually happens" })).toBeVisible();
    }
    for (let i = 0; i < nChecks; i++) {
      const check = graded.first(); // answered checks drop out of the locator
      await check.locator("label").first().click();
      await check.getByText("Sure", { exact: true }).click();
      await check.getByRole("button", { name: "Check answer" }).click();
    }
    await expect(page.getByRole("heading", { name: /Correct\.|Not quite\./ })).toHaveCount(nChecks);

    // Wait for the completion to be saved (a server action POST) before reloading.
    const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.ok());
    await page.getByRole("button", { name: "Mark complete" }).click();
    await saved;
    await expect(page.getByText("Lesson complete")).toBeVisible();
    await expectNoAxeViolations(page);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/u1-${slug}.png`, fullPage: true });

    expect(errors).toEqual([]);
  });
}
