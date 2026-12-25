import { readdirSync } from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// The product track (P1–P5): step through every lesson, answer every check, and run axe
// with every step revealed. Then play the P3 scenario along the expert path.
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
  const db = createClient({ url: "file:data/test.db" });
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

async function revealAll(page: Page) {
  const status = page.getByText(/^Step \d+ of \d+$/);
  const total = Number((await status.textContent())?.match(/of (\d+)/)?.[1]);
  expect(total).toBeGreaterThanOrEqual(4);
  for (let i = 1; i < total; i++) {
    await page.getByRole("button", { name: /Continue/ }).click();
    await expect(status).toHaveText(`Step ${i + 1} of ${total}`);
  }
}

test("the product track has 17 lessons", () => {
  expect(LESSONS).toHaveLength(17);
});

for (const key of LESSONS) {
  test(`${key}: step through, answer checks, axe`, async ({ page }) => {
    const errors = collectErrors(page);
    const res = await page.goto(`/m/${key}`);
    expect(res?.status()).toBe(200);
    await expect(page.getByText("Not written yet")).toHaveCount(0);
    await revealAll(page);

    const setup = page.getByRole("region", { name: /Setup · shell/ });
    await expect(setup).toHaveCount(LABS.includes(key) ? 1 : 0);
    if (LABS.includes(key)) await expect(setup).toContainText("claude --permission-mode acceptEdits");

    const predict = page.locator("fieldset", { has: page.getByRole("button", { name: "Lock in prediction" }) });
    await expect(predict).toHaveCount(1);
    await predict.locator("label").first().click();
    await predict.getByRole("button", { name: "Lock in prediction" }).click();
    await expect(page.getByRole("heading", { name: "Here's what usually happens" })).toBeVisible();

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
    await page.getByRole("button", { name: "Complete lesson" }).click();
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
  const scenario = page.getByRole("region", { name: "The prototype escaped", exact: true });
  for (let i = 0; i < 8 && (await scenario.count()) === 0; i++) {
    await page.getByRole("button", { name: /Continue/ }).click();
    await page.waitForTimeout(300);
  }
  const path: [index: number, next: string][] = [
    [1, "Can they play with it?"],
    [1, "Why not just ship it?"],
    [0, "What do we tell Meridian?"],
    [1, "A pilot with an owner"],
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
