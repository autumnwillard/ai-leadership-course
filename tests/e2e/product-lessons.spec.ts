import { readdirSync } from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// The product track (P1–P5): open every lesson, answer every check, and run axe
// with every step on the page. Then play the P3 scenario along the expert path.
const MODULES = [
  "p1-how-ai-is-changing-product",
  "p2-ai-in-your-product-process",
  "p3-prototyping-to-learn",
  "p4-specs-agents-can-execute",
  "p5-shipping-ai-features",
];
const LESSONS = MODULES.flatMap((m) =>
  readdirSync(path.join("content/modules", m))
    .filter((f) => f.endsWith(".mdx"))
    .sort()
    .map((f) => `${m}/${f.replace(/\.mdx$/, "")}`),
);
const LABS = [
  "p2-ai-in-your-product-process/03-build-the-intake-loop",
  "p3-prototyping-to-learn/02-build-one",
  "p4-specs-agents-can-execute/01-write-a-prd-slice-with-acceptance-checks",
  "p5-shipping-ai-features/04-a-20-case-eval-with-an-agent-grader",
];
const SCENARIO = "p3-prototyping-to-learn/03-the-prototype-escaped";
const SHOTS = process.env.SHOT_DIR;

// Other specs share the test DB, so leave no progress behind.
async function resetDb() {
  const db = createClient({ url: "file:data/test.db", timeout: 5000 });
  await db
    .batch([
      "DELETE FROM settings WHERE key LIKE 'scenario:%'",
      "DELETE FROM attempts WHERE objective_id GLOB 'p[1-5].*'",
      "DELETE FROM lesson_progress WHERE lesson_key GLOB 'p[1-5]-*'",
    ])
    .catch(() => {}); // cold DB: no tables yet
  db.close();
}
test.beforeAll(resetDb);
test.afterAll(resetDb);
test.describe.configure({ timeout: 120_000 });

async function expectNoAxeViolations(page: Page) {
  // Next drops the title for a moment while it refreshes after a save.
  await page.waitForTimeout(500);
  await expect(page).toHaveTitle(/\S/);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return errors;
}

async function expectSteps(page: Page) {
  const status = page.getByText(/^Step \d+ of \d+$/);
  const total = Number((await status.textContent())?.match(/of (\d+)/)?.[1]);
  expect(total).toBeGreaterThanOrEqual(4);
}

test("the product track has 21 lessons", () => {
  expect(LESSONS).toHaveLength(21);
});

for (const key of LESSONS) {
  test(`${key}: steps, answer checks, axe`, async ({ page }) => {
    const errors = collectErrors(page);
    const res = await page.goto(`/m/${key}`);
    await page.waitForLoadState("networkidle"); // hydrated, so the first click counts
    expect(res?.status()).toBe(200);
    await expect(page.getByText("Coming later")).toHaveCount(0);
    await expectSteps(page);

    const setup = page.getByRole("region", { name: /Setup · shell/ });
    await expect(setup).toHaveCount(LABS.includes(key) ? 1 : 0);
    if (LABS.includes(key)) await expect(setup).toContainText("claude --permission-mode acceptEdits");

    const predict = page.locator("fieldset", { has: page.getByRole("button", { name: "Lock in prediction" }) });
    const nPredicts = await predict.count();
    // P1.4, P3.1 and P3.5 start with a decision to make in the toy, so they have no prediction.
    expect(nPredicts).toBeGreaterThanOrEqual(/(00-plan-with-a-prototype|04-is-it-good-enough|04-choose-what-to-build)$/.test(key) ? 0 : 1);
    for (let i = 0; i < nPredicts; i++) {
      const p = predict.first(); // locked predictions drop out of the locator
      await p.locator("label").first().click();
      await p.getByRole("button", { name: "Lock in prediction" }).click();
    }
    await expect(page.getByRole("heading", { name: "Here's what usually happens" })).toHaveCount(nPredicts);

    const graded = page.locator("fieldset", { has: page.getByRole("button", { name: "Check answer" }) });
    const nChecks = await graded.count();
    expect(nChecks).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < nChecks; i++) {
      const check = graded.first(); // answered checks drop out of the locator
      await check.locator("label").first().click();
      await check.getByText("Sure", { exact: true }).click();
      await check.getByRole("button", { name: "Check answer" }).click();
    }
    await expect(page.getByRole("heading", { name: /Correct\.|Not quite\./ })).toHaveCount(nChecks);

    const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.ok());
    await page.getByRole("button", { name: "Mark complete" }).click();
    await saved;
    await expect(page.getByText("Lesson complete")).toBeVisible();
    await expectNoAxeViolations(page);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${key.replace("/", "_")}.png`, fullPage: true });
    expect(errors).toEqual([]);
  });
}

test("the escaped-prototype scenario reaches its good ending on the expert path", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(`/m/${SCENARIO}`);
  const scenario = page.getByRole("region", { name: "Sales showed your prototype to a customer", exact: true });
  const path: [index: number, next: string][] = [
    [1, "Meridian wants to try the page"],
    [1, "Raj offers to finish the page"],
    [0, "What do we tell Meridian?"],
    [1, "Meridian joins a trial"],
  ];
  for (const [index, next] of path) {
    await scenario.getByRole("radio").nth(index).check({ force: true });
    await scenario.getByRole("button", { name: "Commit decision" }).click();
    await expect(scenario.getByRole("heading", { name: next, exact: true })).toBeVisible();
  }
  await expect(scenario.getByText("Good ending")).toBeVisible();
  await expect(scenario.getByText("You matched the expert on 4 of 4 decisions.")).toBeVisible();
  await expectNoAxeViolations(page);
  expect(errors).toEqual([]);
});
