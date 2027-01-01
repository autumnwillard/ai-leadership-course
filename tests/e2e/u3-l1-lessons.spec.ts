import { readdirSync } from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// U3 and L1: open every written lesson, answer every check, and run axe
// with every step on the page.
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
const MANUAL_LABS = ["u3-scaling-yourself/07-brief-a-subagent", "u3-scaling-yourself/08-build-a-reviewer", "u3-scaling-yourself/10-change-a-shared-tool", "u3-scaling-yourself/11-check-a-connected-agent", "u3-scaling-yourself/08-shorten-claude-md", "u3-scaling-yourself/09-share-claude-md"];
const TOYS = [
  "u3-scaling-yourself/01-the-trust-ladder",
  "u3-scaling-yourself/06-when-to-use-a-subagent",
  "u3-scaling-yourself/08-build-a-reviewer",
  "u3-scaling-yourself/09-choose-a-connection",
  "u3-scaling-yourself/10-change-a-shared-tool",
  "l1-leading-adoption/01-where-ai-should-change-the-work",
  "l1-leading-adoption/02-where-it-gets-stuck",
  "l1-leading-adoption/03-share-a-good-setup",
  "l1-leading-adoption/04-agents-that-run-agents",
  "l1-leading-adoption/05-design-an-ai-factory",
  "l1-leading-adoption/06-plan-the-stages",
  "l1-leading-adoption/07-a-team-of-people-and-agents",
];
// Short lessons have one check.
const SHORT = ["l1-leading-adoption/01-where-ai-should-change-the-work", "l1-leading-adoption/03-share-a-good-setup"];
const SHOTS = process.env.SHOT_DIR;

// Other specs share the test DB, so leave no progress behind.
async function resetDb() {
  const db = createClient({ url: "file:data/test.db", timeout: 5000 });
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

test("the written lessons are found", () => {
  expect(LESSONS.length).toBeGreaterThan(12);
});

for (const key of LESSONS) {
  test(`${key}: steps, answer checks, axe`, async ({ page }) => {
    const errors = collectErrors(page);
    const res = await page.goto(`/m/${key}`);
    expect(res?.status()).toBe(200);
    await page.waitForLoadState("networkidle"); // a click before the page is ready is lost
    await expect(page.getByText("Coming later")).toHaveCount(0);
    await expectSteps(page);

    const setup = page.getByRole("region", { name: /Setup · shell/ });
    const mode = LABS.includes(key) ? "acceptEdits" : MANUAL_LABS.includes(key) ? "manual" : null;
    await expect(setup).toHaveCount(mode ? 1 : 0);
    if (mode) await expect(setup).toContainText(`claude --permission-mode ${mode}`);

    const predict = page.locator("fieldset", { has: page.getByRole("button", { name: "Lock in prediction" }) });
    const hasToy = TOYS.includes(key); // a toy opens the lesson instead of a prediction
    await expect(predict).toHaveCount(hasToy ? 0 : 1);
    if (!hasToy) {
      await predict.locator("label").first().click();
      await predict.getByRole("button", { name: "Lock in prediction" }).click();
      await expect(page.getByRole("heading", { name: "Here's what usually happens" })).toBeVisible();
    }

    const graded = page.locator("fieldset", { has: page.getByRole("button", { name: "Check answer" }) });
    await expect(graded.first()).toBeVisible();
    const nChecks = await graded.count();
    expect(nChecks).toBeGreaterThanOrEqual(SHORT.includes(key) ? 1 : 2);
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
