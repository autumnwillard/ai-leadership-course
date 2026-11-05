import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// U1 lessons 2–6: step through every lesson, answer every check, and run axe
// with every step revealed, in both themes.
const LESSONS = [
  "02-goal-a-way-to-check-it",
  "03-context-that-persists",
  "04-plan-first-then-execute",
  "05-off-the-rails",
  "06-review-output-fast",
];

const SHOTS = process.env.SHOT_DIR;

async function expectNoAxeViolations(page: Page) {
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
  test(`U1 ${slug}: step through, answer checks, axe in both themes`, async ({ page }) => {
    test.setTimeout(120_000); // every step, every check, and axe twice
    const errors = collectErrors(page);
    await page.addInitScript(() => {
      // Light on the second visit, so one test covers both themes.
      const visits = Number(sessionStorage.getItem("visits") ?? "0") + 1;
      sessionStorage.setItem("visits", String(visits));
      localStorage.setItem("theme", visits === 1 ? "dark" : "light");
    });

    const path = `/m/u1-agent-craft/${slug}`;
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.getByText("Not written yet")).toHaveCount(0);

    // Reveal every step. Checks don't block Continue.
    const status = page.getByText(/^Step \d+ of \d+$/);
    const total = Number((await status.textContent())?.match(/of (\d+)/)?.[1]);
    expect(total).toBeGreaterThanOrEqual(5);
    for (let i = 1; i < total; i++) {
      await page.getByRole("button", { name: /Continue/ }).click();
      await expect(status).toHaveText(`Step ${i + 1} of ${total}`);
    }

    // Every lesson has one prediction, at least two graded checks and a lab.
    await expect(page.getByRole("button", { name: "Lock in prediction" })).toHaveCount(1);
    const graded = page.locator("fieldset", { has: page.getByRole("button", { name: "Check answer" }) });
    const nChecks = await graded.count();
    expect(nChecks).toBeGreaterThanOrEqual(2);
    await expect(page.getByRole("region", { name: /Setup · shell/ })).toBeVisible();

    // Answer everything so axe also sees the feedback states.
    const predict = page.locator("fieldset", { has: page.getByRole("button", { name: "Lock in prediction" }) });
    await predict.locator("label").first().click();
    await predict.getByRole("button", { name: "Lock in prediction" }).click();
    await expect(page.getByRole("heading", { name: "Here's what usually happens" })).toBeVisible();
    for (let i = 0; i < nChecks; i++) {
      const check = graded.first(); // answered checks drop out of the locator
      await check.locator("label").first().click();
      await check.getByText("Sure", { exact: true }).click();
      await check.getByRole("button", { name: "Check answer" }).click();
    }
    await expect(page.getByRole("heading", { name: /Correct\.|Not quite\./ })).toHaveCount(nChecks);

    // Wait for the completion to be saved (a server action POST) before reloading.
    const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.ok());
    await page.getByRole("button", { name: "Complete lesson" }).click();
    await saved;
    await expect(page.getByText("Lesson complete")).toBeVisible();
    await expectNoAxeViolations(page);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/u1-${slug}-dark.png`, fullPage: true });

    // Completed lessons render every step on load: check the light theme too.
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByText("Lesson complete")).toBeVisible();
    await expect(page.locator("html")).toHaveClass(/light/);
    await expectNoAxeViolations(page);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/u1-${slug}-light.png`, fullPage: true });

    expect(errors).toEqual([]);
  });
}
