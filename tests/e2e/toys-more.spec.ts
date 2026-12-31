import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

// Plays the toys in U2.2, L1.2, P2.4, P3.1 and P4.1 to the end with the keyboard, on a desktop and a phone, then runs axe.
test.describe.configure({ timeout: 90_000 });

const press = (t: Locator, role: "radio" | "checkbox" | "button", name: string | RegExp) =>
  t.getByRole(role, { name, exact: typeof name === "string" }).press("Space");

/** The first press can land before React is listening, so repeat it until the page answers. */
const firstPress = (act: () => Promise<void>, seen: () => Promise<void>) =>
  expect(async () => { await act(); await seen(); }).toPass();

async function check(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390])
  test.describe(`at ${width}px`, () => {
    test.beforeEach(({ page }) => page.setViewportSize({ width, height: 900 }));

    test("cohort: the same rows give three headlines", async ({ page }) => {
      await page.goto("/m/u2-your-work-with-agents/02-data-analysis");
      const t = page.getByRole("region", { name: "One spreadsheet, eight answers" });
      const before = await t.getByRole("status").innerText();
      await firstPress(() => press(t, "radio", "Everyone"), () => expect(t.getByRole("status")).not.toHaveText(before, { timeout: 500 }));
      for (const who of ["Everyone", "Self-serve only"])
        for (const split of ["Launch date", "Saw the checklist"])
          for (const blanks of ["Count as gone", "Leave out"]) {
            await press(t, "radio", who);
            await press(t, "radio", split);
            await press(t, "radio", blanks);
          }
      await expect(t.getByRole("status")).toContainText("up 3 points");
      await expect(t.getByRole("status")).toContainText("the team’s rules");
      await expect(t.getByText("(found)")).toHaveCount(3);
      await expect(t.getByText(/You found all three/)).toBeVisible();
      await check(page);
    });

    test("gap: each wait says where to look", async ({ page }) => {
      await page.goto("/m/l1-leading-adoption/02-where-it-gets-stuck");
      const t = page.getByRole("group", { name: "Where did your piece of work wait longest?" });
      await expect(t.getByRole("radio", { name: "Waiting to reach people" })).toBeChecked();
      await firstPress(() => press(t, "radio", "Waiting for approval"), () => expect(t.getByText("Every item getting the same scrutiny")).toBeVisible({ timeout: 500 }));
      await expect(t.getByText("What to try first")).toHaveCount(1);
      await check(page);
    });

    test("sample: a mix finds the risky mistake every week", async ({ page }) => {
      await page.goto("/m/p2-ai-in-your-product-process/04-run-it-as-a-team");
      const t = page.getByRole("region", { name: "Which ten do you read?" });
      const toWeekTen = async () => {
        for (let n = 2; n <= 10; n++) {
          await press(t, "button", "Next week");
          await expect(t.getByText(`Week ${n} of 10`)).toBeVisible();
        }
      };
      await firstPress(() => press(t, "radio", "Risky only"), () => expect(t.getByText(/^All five risky messages, plus/)).toBeVisible({ timeout: 500 }));
      await toWeekTen();
      await expect(t.getByRole("status")).toContainText("You only looked where you expected trouble");
      await press(t, "radio", "A mix");
      await expect(t.getByText("Week 1 of 10")).toBeVisible();
      await toWeekTen();
      await expect(t.getByRole("status")).toContainText("You did it.");
      await check(page);
    });

    test("prototype: rough it up, then match eight situations", async ({ page }) => {
      await page.goto("/m/p3-prototyping-to-learn/01-prototype-or-write");
      const r = page.getByRole("region", { name: "How rough should it be?" });
      await expect(r.getByRole("status")).toContainText("0 of 3");
      await firstPress(() => press(r, "radio", "Your real words"), () => expect(r.getByRole("status")).not.toContainText("0 of 3", { timeout: 500 }));
      await press(r, "radio", "Grey boxes");
      await press(r, "radio", "On");
      await expect(r.getByRole("status")).toContainText("All three");

      const a = page.getByRole("region", { name: "What would answer it?" });
      const right = ["Clickable prototype", "Two or three versions", "Realistic prototype", "Signed pilot or paid trial", "Written spec", "Engineer's spike", "Just change it", "Run it by hand"];
      await press(a, "radio", "Written spec"); // one wrong try, so the score isn't perfect
      await press(a, "button", "Try it");
      await expect(a.getByRole("status")).toContainText("That won't tell you.");
      for (const [i, name] of right.entries()) {
        await press(a, "radio", name);
        await press(a, "button", "Try it");
        if (i < right.length - 1) await press(a, "button", "Next situation");
      }
      await expect(a.getByRole("status")).toContainText("That's all eight, and you got 7 on your first try");
      await check(page);
    });

    test("pin it down: only the two edge rows rule out the other builds", async ({ page }) => {
      await page.goto("/m/p4-specs-agents-can-execute/01-write-a-prd-slice-with-acceptance-checks");
      const t = page.getByRole("region", { name: "Pin it down" });
      const row = (name: RegExp) => t.getByRole("checkbox", { name });
      await firstPress(() => row(/Monday/).check(), () => expect(t.getByRole("status")).not.toContainText("With no rows", { timeout: 500 }));
      await row(/Wednesday/).check();
      await expect(t.getByRole("status")).not.toContainText("only the build you meant");
      await row(/Monday/).uncheck();
      await row(/Wednesday/).uncheck();
      await row(/Tuesday 09/).check();
      await row(/Tuesday 17/).check();
      await expect(t.getByRole("status")).toContainText("only the build you meant");
      await check(page);
    });
  });
