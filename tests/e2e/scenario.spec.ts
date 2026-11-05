import { createClient } from "@libsql/client";
import { expect, test, type Locator, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// The scenario simulator (J3.4) played by keyboard to two endings, resumed after a reload,
// plus render checks for <Trap>, <Compare> and code in AgentLab `setup`.
// Lesson progress for the lessons touched here is reset before and after, so the order
// of spec files (shared test DB) doesn't matter.

const LESSON = "/m/j3-should-this-be-ai-judging-proposals/04-what-a-credible-plan-contains";
const TOUCHED = [
  "j3-should-this-be-ai-judging-proposals/04-what-a-credible-plan-contains",
  "u1-agent-craft/02-goal-a-way-to-check-it",
  "u1-agent-craft/06-review-output-fast",
];
const SHOTS = process.env.SHOT_DIR;
const NAV = { timeout: 60_000 };

async function resetDb() {
  const db = createClient({ url: "file:data/test.db" });
  // The tables exist once the app has migrated; ignore a cold DB.
  await db
    .batch([
      "DELETE FROM settings WHERE key LIKE 'scenario:%'",
      "DELETE FROM attempts WHERE source = 'scenario'",
      ...TOUCHED.map((k) => ({ sql: "DELETE FROM lesson_progress WHERE lesson_key = ?", args: [k] })),
    ])
    .catch(() => {});
  db.close();
}

test.beforeAll(resetDb);
test.afterAll(resetDb);
test.describe.configure({ timeout: 180_000 });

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

/** Waits for the next server action POST to finish. */
function serverAction(page: Page) {
  return page.waitForResponse((r) => r.request().method() === "POST" && r.request().headers()["next-action"] !== undefined, NAV);
}

/** Clicks Continue until `target` is on the page (a no-op if it already is). */
async function revealUntil(page: Page, target: Locator) {
  for (let i = 0; i < 12 && (await target.count()) === 0; i++) {
    const saved = serverAction(page);
    await page.getByRole("button", { name: /Continue/ }).click();
    await saved;
  }
  await expect(target.first()).toBeVisible(NAV);
}

/** Picks option `index` (0-based) with the keyboard and commits it with Enter. */
async function decide(page: Page, scenario: Locator, index: number) {
  const radios = scenario.getByRole("radio");
  await radios.first().focus();
  await page.keyboard.press("Space");
  for (let i = 0; i < index; i++) await page.keyboard.press("ArrowDown");
  await expect(radios.nth(index)).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(scenario.getByRole("button", { name: "Commit decision" })).toBeFocused();
  const saved = serverAction(page);
  await page.keyboard.press("Enter");
  await saved;
}

async function expectNode(scenario: Locator, title: string) {
  await expect(scenario.getByRole("heading", { name: title, exact: true })).toBeFocused();
}

test("the J3 scenario plays to two endings by keyboard, resumes after reload, and passes axe in both themes", async ({ page }) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem("theme")) localStorage.setItem("theme", "dark");
  });
  await page.goto(LESSON);
  const scenario = page.getByRole("region", { name: "The support auto-reply pitch" });
  await revealUntil(page, scenario);
  await expect(scenario.getByRole("heading", { name: "The pitch" })).toBeVisible();

  // Artifacts are native disclosures: open them by keyboard so axe sees their tables.
  const artifacts = scenario.locator("details summary");
  for (let i = 0; i < (await artifacts.count()); i++) {
    await artifacts.nth(i).focus();
    await page.keyboard.press("Enter");
  }
  await expect(scenario.getByRole("table", { name: /Support dashboard/ })).toBeVisible();
  await expectNoAxeViolations(page);

  // Run 1, the expert path. First call: ask for evidence.
  await decide(page, scenario, 1);
  await expectNode(scenario, "The numbers come back");
  const status = scenario.getByRole("status");
  await expect(status).toContainText("Good call");
  await expect(status).toContainText("Team trust down 5 to 45 (worse)");
  await expect(scenario.getByText("Expert rationale")).toBeVisible();
  await expect(scenario.getByText("−5 worse")).toBeVisible();

  // Resume: a reload comes back to the same node with the same meters.
  await page.reload();
  const resumed = page.getByRole("region", { name: "The support auto-reply pitch" });
  await expect(resumed.getByRole("heading", { name: "The numbers come back" })).toBeVisible(NAV);
  await expect(resumed.getByText("Your decisions so far (1)")).toBeVisible();
  await expect(resumed.getByText("45", { exact: true })).toBeVisible();

  await decide(page, resumed, 1); // scope down to how-to drafts
  await expectNode(resumed, "Approve with conditions");
  await decide(page, resumed, 0); // owner, measure, stop rule
  await expectNode(resumed, "Four weeks into the pilot");
  await decide(page, resumed, 1); // widen carefully
  await expectNode(resumed, "One quarter later");
  await expect(resumed.getByText("Good ending")).toBeVisible();
  await expect(resumed.getByText("Demonstrated:")).toHaveCount(2);
  await expect(resumed.getByText("You matched the expert on 4 of 4 decisions.")).toBeVisible();

  const showExpert = resumed.getByRole("button", { name: "Show the expert path" });
  await showExpert.focus();
  await page.keyboard.press("Enter");
  await expect(resumed.getByRole("button", { name: "Hide the expert path" })).toHaveAttribute("aria-expanded", "true");
  await expect(resumed.getByRole("heading", { name: "The expert path" })).toBeVisible();
  await expectNoAxeViolations(page);
  if (SHOTS) await resumed.screenshot({ path: `${SHOTS}/scenario-good-dark.png` });

  // Run 2: approve as pitched, then patch the prompt. Ends badly.
  await resumed.getByRole("button", { name: "Replay" }).focus();
  const restarted = serverAction(page);
  await page.keyboard.press("Enter");
  await restarted;
  await expectNode(resumed, "The pitch");
  await expect(resumed.getByText("50", { exact: true })).toBeVisible();
  await decide(page, resumed, 0);
  await expectNode(resumed, "Two weeks after launch");
  await expect(resumed.getByRole("status")).toContainText("Costly");
  await expect(resumed.getByRole("status")).toContainText("Customer risk up 30 to 60 (worse)");
  const diff = resumed.locator("details", { hasText: "Dana's proposed fix" });
  await diff.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(diff.getByText("Added:")).toBeAttached();
  await decide(page, resumed, 1);
  await expectNode(resumed, "The incident");
  await expect(resumed.getByText("Bad ending")).toBeVisible();
  await expect(resumed.getByText("Not yet:")).toHaveCount(2);
  await expect(resumed.getByText("You matched the expert on 0 of 2 decisions.")).toBeVisible();
  if (SHOTS) await resumed.screenshot({ path: `${SHOTS}/scenario-bad-dark.png` });

  // Light theme: the finished state is restored on reload.
  await page.evaluate(() => localStorage.setItem("theme", "light"));
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/light/);
  const light = page.getByRole("region", { name: "The support auto-reply pitch" });
  await expect(light.getByText("Bad ending")).toBeVisible(NAV);
  await light.getByRole("button", { name: "Show the expert path" }).click();
  await expectNoAxeViolations(page);
  if (SHOTS) await light.screenshot({ path: `${SHOTS}/scenario-bad-light.png` });

  // Each finished run recorded one attempt per objective, graded by the rule in lib/scenarios.ts.
  const db = createClient({ url: "file:data/test.db" });
  const rows = (
    await db.execute("SELECT objective_id, correct FROM attempts WHERE source = 'scenario' ORDER BY id")
  ).rows.map((r) => `${r.objective_id}:${r.correct}`);
  db.close();
  expect(rows).toEqual(["j3.ask:1", "j3.scope:1", "j3.ask:0", "j3.scope:0"]);

  expect(errors).toEqual([]);
});

for (const theme of ["dark", "light"] as const) {
  test(`Trap, Compare and setup code render accessibly (${theme})`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);

    // <Compare> in U1.2.
    await page.goto("/m/u1-agent-craft/02-goal-a-way-to-check-it");
    const compare = page.getByRole("group", { name: "The same ask, two ways" });
    await revealUntil(page, compare);
    await expect(compare.getByRole("region", { name: "One-line ask" })).toContainText("Summarize the customer feedback");
    await expect(compare.getByRole("region", { name: "With a brief" })).toContainText("Stronger");
    await expect(compare.getByRole("region", { name: "One-line ask" })).toContainText("Weaker");
    await expectNoAxeViolations(page);
    if (SHOTS) await compare.screenshot({ path: `${SHOTS}/compare-${theme}.png` });

    // <Trap> and code in `setup` in U1.6.
    await page.goto("/m/u1-agent-craft/06-review-output-fast");
    const lab = page.getByRole("region", { name: "Review output fast", exact: true });
    await revealUntil(page, lab);
    await expect(lab.locator("code", { hasText: "! bash setup.sh" })).toBeVisible();
    const traps = lab.locator("li", { hasText: "Planted trap" });
    await expect(traps).toHaveCount(4);
    await expect(traps.first()).toContainText('"Verified ✅" with no evidence.');
    await expect(lab.locator("li", { hasText: "The noise." })).not.toContainText("Planted trap");
    await expectNoAxeViolations(page);
    if (SHOTS) await lab.screenshot({ path: `${SHOTS}/trap-setup-${theme}.png` });

    expect(errors).toEqual([]);
  });
}
