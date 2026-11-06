import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const SHOTS = process.env.SHOT_DIR;
const PAGES = [
  "/",
  "/map",
  "/labs",
  "/m/u0-start-here",
  "/m/u0-start-here/01-what-changed-in-the-last-6-months",
  "/m/u0-start-here/02-diagnostic",
  "/m/u1-agent-craft",
  "/m/u1-agent-craft/01-the-agent-loop-felt",
  "/m/u1-agent-craft/quiz",
  "/m/u2-your-work-with-agents",
  "/glossary",
  "/review",
  "/settings",
];

async function setTheme(page: Page, theme: "dark" | "light") {
  await page.addInitScript((t) => {
    localStorage.setItem("theme", t);
    sessionStorage.setItem("sb-boot", "1"); // the home boot sequence has its own spec
  }, theme);
}

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const summary = results.violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
  );
  expect(summary).toEqual([]);
}

for (const theme of ["dark", "light"] as const) {
  test.describe(`${theme} theme`, () => {
    test.beforeEach(({ page }) => setTheme(page, theme));

    for (const path of PAGES) {
      test(`renders ${path} without errors or axe violations`, async ({
        page,
      }) => {
        // The glossary is one long page; axe needs longer than the default 30s under load.
        if (path === "/glossary") test.slow();
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.on(
          "console",
          (m) => m.type() === "error" && errors.push(m.text()),
        );
        const res = await page.goto(path);
        expect(res?.status()).toBe(200);
        // networkidle never settles under `next dev`; wait for the page itself.
        await page.waitForLoadState("load");
        await expect(page.locator("#main")).toBeVisible();
        if (SHOTS)
          await page.screenshot({
            path: `${SHOTS}/${theme}${path.replaceAll("/", "_") || "_home"}.png`,
            fullPage: true,
            // The default caret: "hide" restyles inputs and can race hydration (/glossary has a search field).
            caret: "initial",
          });
        await expectNoAxeViolations(page);
        expect(errors).toEqual([]);
      });
    }
  });
}

test("a lesson can be completed end to end, and progress persists", async ({
  page,
}) => {
  test.slow(); // Cold `next dev` compiles plus a full-page axe run.
  const theme = "dark";
  await setTheme(page, theme);
  await page.goto("/m/u1-agent-craft/01-the-agent-loop-felt");

  // Step 1: ungraded prediction.
  await page.getByText("Looks for and reads the files").click();
  await page.getByRole("button", { name: "Lock in prediction" }).click();
  await expect(
    page.getByRole("heading", { name: "Here's what usually happens" }),
  ).toBeVisible();

  // Step 2: the agent lab, with a check-back reflection.
  await page.getByRole("button", { name: /Continue/ }).click();
  const lab = page.getByRole("region", { name: "The agent loop, felt" });
  await expect(lab).toBeVisible();
  await expect(lab.getByText("Setup · shell")).toBeVisible();
  await lab.getByText("Partly").click();
  await lab
    .getByLabel("What did you have to fix or redirect?")
    .fill("It invented an owner for the runbook item.");
  await lab.getByRole("button", { name: "Save reflection" }).click();
  await expect(lab.getByText(/Saved ·/)).toBeVisible();
  if (SHOTS) await lab.screenshot({ path: `${SHOTS}/lab-card-${theme}.png` });

  // Steps 3–5, including two graded checks.
  await page.getByRole("button", { name: /Continue/ }).click();
  await page.getByRole("button", { name: /Continue/ }).click();
  await page.getByRole("button", { name: /Continue/ }).click();
  const check = page.locator("fieldset", { hasText: "Run 1 lists Marcus" });
  await check.getByText("The input is ambiguous").click();
  await check.getByText("Sure", { exact: true }).click();
  await check.getByRole("button", { name: "Check answer" }).click();
  await expect(check.getByRole("heading", { name: "Correct." })).toBeVisible();
  if (SHOTS)
    await check.screenshot({ path: `${SHOTS}/check-card-${theme}.png` });

  await page.getByRole("button", { name: /Continue/ }).click();
  await page.getByRole("button", { name: "Complete lesson" }).click();
  await expect(page.getByText("Lesson complete")).toBeVisible();
  // Every step is now revealed, so axe sees the lab card, checks and callouts too.
  await expectNoAxeViolations(page);
  if (SHOTS)
    await page.screenshot({
      path: `${SHOTS}/lesson-complete-${theme}.png`,
      fullPage: true,
    });

  await page.goto("/");
  const missions = page
    .getByRole("navigation", { name: "Main menu" })
    .getByRole("link", { name: /^Missions/ });
  await expect(missions).toContainText("1/74");
  await missions.focus();
  await expect(
    page.getByRole("region", { name: "Missions" }).getByRole("listitem").filter({ hasText: "Use" }),
  ).toContainText("1/18");
  await page.goto("/labs");
  await expect(
    page.getByRole("link", { name: /The agent loop, felt.*Done/ }),
  ).toBeVisible();
});

test("a completed lesson (every step revealed) passes axe in light theme", async ({
  page,
}) => {
  await setTheme(page, "light");
  await page.goto("/m/u1-agent-craft/01-the-agent-loop-felt");
  await expect(page.getByText("Lesson complete")).toBeVisible();
  await expectNoAxeViolations(page);
  if (SHOTS)
    await page.screenshot({
      path: `${SHOTS}/lesson-complete-light.png`,
      fullPage: true,
    });
});
