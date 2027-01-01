import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { CORE } from "./course";

const SHOTS = process.env.SHOT_DIR;
const PAGES = [
  "/",
  "/map",
  "/labs",
  "/m/u0-start-here",
  "/m/u0-start-here/04-do-one-of-your-own-jobs",
  "/m/u0-start-here/00-what-ai-is",
  "/m/u0-start-here/01-what-changed-in-the-last-6-months",
  "/m/u0-start-here/02-diagnostic",
  "/m/u0-start-here/03-meet-larkspur",
  "/m/u1-agent-craft",
  "/m/u1-agent-craft/01-the-agent-loop-felt",
  "/m/u1-agent-craft/quiz",
  "/m/u4-build-with-ai/01-make-something-youll-use",
  "/m/u4-build-with-ai/02-have-it-prove-it-works",
  "/m/u4-build-with-ai/03-hand-over-the-whole-job",
  "/m/u4-build-with-ai/04-make-it-good",
  "/m/u2-your-work-with-agents/quiz",
  "/m/u3-scaling-yourself/quiz",
  "/m/p1-how-ai-is-changing-product/quiz",
  "/m/p2-ai-in-your-product-process/quiz",
  "/m/p3-prototyping-to-learn/quiz",
  "/m/p4-specs-agents-can-execute/quiz",
  "/m/p5-shipping-ai-features/quiz",
  "/m/j1-concepts-that-drive-decisions/quiz",
  "/m/e3-review-quality-and-security/quiz",
  "/m/e3-review-quality-and-security/03-risk-classified-review-lanes",
  "/m/j3-should-this-be-ai-judging-proposals/quiz",
  "/m/j3-should-this-be-ai-judging-proposals/01-ai-not-ai-ai-human",
  "/m/j3-should-this-be-ai-judging-proposals/05-build-compose-or-buy",
  "/m/j4-cost-and-impact/quiz",
  "/m/j5-risk-and-governance/quiz",
  "/m/l1-leading-adoption/quiz",
  "/m/u4-build-with-ai",
  "/m/u4-build-with-ai/05-put-ai-in-what-you-build",
  "/m/u2-your-work-with-agents",
  "/m/j2-tools-vendors-and-hype",
  "/m/j2-tools-vendors-and-hype/quiz",
  "/m/j4-cost-and-impact",
  "/m/j4-cost-and-impact/03-the-misleading-dashboard",
  "/m/j5-risk-and-governance",
  "/m/j5-risk-and-governance/01-inject-your-own-agent",
  "/m/j5-risk-and-governance/02-permissions-and-sandboxing-you-should-demand",
  "/m/j5-risk-and-governance/03-work-nobody-understands",
  "/m/e3-review-quality-and-security/01-when-pr-volume-triples",
  "/m/e2-team-workflows-that-work/02-the-repo-is-the-interface",
  "/m/capstones",
  "/m/capstones/01-agent-run-workflow",
  "/m/capstones/02-the-pr-flood",
  "/m/capstones/03-the-mostly-fine-feature",
  "/m/capstones/04-from-problem-to-spec",
  "/m/e1-piloting-coding-agents",
  "/m/e1-piloting-coding-agents/quiz",
  "/m/e1-piloting-coding-agents/02-designing-a-fair-bake-off",
  "/m/e2-team-workflows-that-work/quiz",
  "/m/e2-team-workflows-that-work/01-same-ticket-twice",
  "/m/e2-team-workflows-that-work/03-task-fit-at-team-scale",
  "/m/e2-team-workflows-that-work/04-practices-that-transfer",
  "/m/j2-tools-vendors-and-hype/04-your-personal-eval-set",
  "/m/l1-leading-adoption/01-where-ai-should-change-the-work",
  "/m/l1-leading-adoption/03-share-a-good-setup",
  "/answers",
  "/glossary",
  "/review",
  "/settings",
];

async function skipBoot(page: Page) {
  // The home boot sequence has its own spec.
  await page.addInitScript(() => sessionStorage.setItem("sb-boot", "1"));
}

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

test.describe("pages", () => {
  test.beforeEach(({ page }) => skipBoot(page));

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
          path: `${SHOTS}/dark${path.replaceAll("/", "_") || "_home"}.png`,
          fullPage: true,
          // The default caret: "hide" restyles inputs and can race hydration (/glossary has a search field).
          caret: "initial",
        });
      await expectNoAxeViolations(page);
      expect(errors).toEqual([]);
    });
  }
});

test("a lesson can be completed end to end, and progress persists", async ({
  page,
}) => {
  test.slow(); // Cold `next dev` compiles plus a full-page axe run.
  await skipBoot(page);
  await page.goto("/m/u1-agent-craft/01-the-agent-loop-felt");

  // Step 1: ungraded prediction.
  await page.getByText("Looks for and reads the files").click();
  await page.getByRole("button", { name: "Lock in prediction" }).click();
  await expect(
    page.getByRole("heading", { name: "Here's what usually happens" }),
  ).toBeVisible();

  // Step 2: the agent lab, with a check-back reflection.
  const lab = page.getByRole("region", { name: "Watch an agent work" });
  await expect(lab).toBeVisible();
  await expect(lab.getByText("Setup · shell")).toBeVisible();
  await expect(lab.getByRole("region", { name: "Setup · shell" })).toContainText(
    "cp -R '",
  );
  await expect(lab.getByRole("region", { name: "Setup · shell" })).toContainText(
    "cd ~/starboard-labs/u1-1-agent-loop && claude",
  );
  await expect(lab.getByRole("region", { name: "Start over · shell" })).toContainText(
    "rm -rf ~/starboard-labs/u1-1-agent-loop",
  );
  await lab.getByText("Partly").click();
  await lab
    .getByLabel("What did you have to fix or redirect?")
    .fill("It invented an owner for the runbook item.");
  await lab.getByRole("button", { name: "Save reflection" }).click();
  await expect(lab.getByText(/Saved ·/)).toBeVisible();
  if (SHOTS) await lab.screenshot({ path: `${SHOTS}/lab-card.png` });

  // Steps 3–5, including two graded checks.
  const check = page.locator("fieldset", { hasText: "it only opened two of the six files" });
  await check.getByText("Ask it to open the other four", { exact: false }).click();
  await check.getByText("Sure", { exact: true }).click();
  await check.getByRole("button", { name: "Check answer" }).click();
  await expect(check.getByRole("heading", { name: "Correct." })).toBeVisible();
  if (SHOTS)
    await check.screenshot({ path: `${SHOTS}/check-card.png` });

  await page.getByRole("button", { name: "Mark complete" }).click();
  await expect(page.getByText("Lesson complete")).toBeVisible();
  // Every step is on the page, so axe sees the lab card, checks and callouts too.
  await expectNoAxeViolations(page);
  if (SHOTS)
    await page.screenshot({
      path: `${SHOTS}/lesson-complete.png`,
      fullPage: true,
    });

  await page.goto("/");
  const missions = page
    .getByRole("navigation", { name: "Main menu" })
    .getByRole("link", { name: /^Missions/ });
  await expect(missions).toContainText(`1/${CORE.length}`);
  await missions.focus();
  await expect(
    page.getByRole("region", { name: "Missions" }).getByRole("listitem").filter({ hasText: "Use" }),
  ).toContainText(`1/${CORE.filter((l) => l.block === "use").length}`);
  await page.goto("/labs");
  await expect(
    page.getByRole("link", { name: /Watch an agent work.*Done/ }),
  ).toBeVisible();
});
