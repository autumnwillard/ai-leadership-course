import { readdirSync } from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// U3 and L1: step through every written lesson, answer every check, and run axe
// with every step revealed.
const MODULES = ["u3-scaling-yourself", "l1-leading-adoption"];
const LESSONS = MODULES.flatMap((m) =>
  readdirSync(path.join("content/modules", m))
    .filter((f) => f.endsWith(".mdx"))
    .sort()
    .map((f) => `${m}/${f.replace(/\.mdx$/, "")}`),
);
const LABS = [
  "u3-scaling-yourself/02-two-agents-at-once",
  "u3-scaling-yourself/03-hooks",
  "u3-scaling-yourself/04-the-overnight-contract-small",
  "u3-scaling-yourself/05-debug-a-bad-session",
];
const TOYS = ["u3-scaling-yourself/01-the-trust-ladder", "l1-leading-adoption/02-where-it-gets-stuck"];
const SHOTS = process.env.SHOT_DIR;

// Other specs share the test DB, so leave no progress behind.
async function resetDb() {
  const db = createClient({ url: "file:data/test.db" });
  await db
    .batch([
      "DELETE FROM attempts WHERE objective_id GLOB 'u3.*' OR objective_id GLOB 'l1.*'",
      "DELETE FROM lesson_progress WHERE lesson_key GLOB 'u3-*' OR lesson_key GLOB 'l1-*'",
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

test("U3 has 5 lessons and L1 has 1 so far", () => {
  expect(LESSONS).toHaveLength(6);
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
    const hasToy = TOYS.includes(key); // a toy opens the lesson instead of a prediction
    await expect(predict).toHaveCount(hasToy ? 0 : 1);
    if (!hasToy) {
      await predict.locator("label").first().click();
      await predict.getByRole("button", { name: "Lock in prediction" }).click();
      await expect(page.getByRole("heading", { name: "Here's what usually happens" })).toBeVisible();
    }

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
