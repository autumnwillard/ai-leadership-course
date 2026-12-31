import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Lesson toys: win each one with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

const toy = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

async function finish(page: Page, shot: string) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  if (SHOTS) await page.locator(".toy").last().scrollIntoViewIfNeeded();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/toy-${shot}.png`, fullPage: true });
}

for (const width of [1280, 390]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("queue: more agents grow the pile, and the lighter lane wins", async ({ page }) => {
      await page.goto("/m/l1-leading-adoption/02-where-it-gets-stuck");
      const t = toy(page, "Where does the work pile up?");
      await t.getByRole("slider", { name: /Agents running/ }).focus();
      await page.keyboard.press("ArrowRight");
      const shipped = await t.getByTestId("shipped").textContent();
      await page.keyboard.press("ArrowRight");
      await expect(t.getByTestId("shipped")).toHaveText(shipped!);
      await expect(t.getByTestId("waiting")).toHaveText("25");
      await t.getByRole("checkbox").focus();
      await page.keyboard.press("Space");
      await expect(t.getByRole("status")).toContainText("You did it.");
      await finish(page, `queue-${width}`);
    });

    test("notes: the right three places give three clean drafts", async ({ page }) => {
      await page.goto("/m/u1-agent-craft/03-context-that-persists");
      const t = toy(page, "The forgetful new hire");
      await expect(t.getByText("Named a customer")).toHaveCount(2);
      for (const name of [/main point/, /name customers/, /real dates/]) {
        await t.getByRole("radiogroup", { name }).getByRole("radio", { name: "Tell it once" }).focus();
        await page.keyboard.press("ArrowRight");
      }
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/toy-notes-mid-${width}.png`, fullPage: true });
      await t.getByRole("radiogroup", { name: /20 steps/ }).getByRole("radio", { name: "Tell it once" }).focus();
      await page.keyboard.press("ArrowLeft"); // wraps to "A skill"
      await expect(t.getByRole("status")).toContainText("Three clean drafts.");
      await finish(page, `notes-${width}`);
    });

    test("trigger: the right four lines open the skill only for follow-ups", async ({ page }) => {
      await page.goto("/m/u2-your-work-with-agents/06-make-a-skill-good");
      const t = toy(page, "When does the agent open the skill?");
      await expect(t.getByText("Opened by mistake")).toHaveCount(2);
      for (const name of [/Helps with meetings/, /Writes the follow-up/, /asks for the action items/, /a recap/, /Not for agendas/]) {
        await t.getByRole("checkbox", { name }).focus();
        await page.keyboard.press("Space");
      }
      await expect(t.getByRole("status")).toContainText("You did it.");
      await finish(page, `trigger-${width}`);
    });

    test("trust: each job has its own best setting", async ({ page }) => {
      await page.goto("/m/u3-scaling-yourself/01-the-trust-ladder");
      const t = toy(page, "Fifty runs");
      for (const [job, setting] of [["Team digest", /read a sample/], ["Ticket sorting", /script stop known mistakes/], ["Customer emails", /Check each result/]] as const) {
        await t.getByRole("radio", { name: job }).check({ force: true });
        await t.getByRole("radio", { name: setting }).check();
        await t.getByRole("button", { name: "Run it 50 times" }).press("Enter");
        await expect(t.getByRole("status")).toContainText("Total:", { timeout: 10_000 });
      }
      await expect(t.getByText("Lowest there is")).toHaveCount(3);
      await expect(t.getByText(/^All three\./)).toBeVisible();
      await finish(page, `trust-${width}`);
    });

    test("Larkspur: book, hit the bug, meet everyone", async ({ page }) => {
      await page.goto("/m/u0-start-here/03-meet-larkspur");
      const product = toy(page, "Try the product");
      await product.getByRole("button", { name: "9:00" }).press("Enter");
      await product.getByRole("button", { name: "1:00" }).press("Enter");
      await expect(product.getByRole("status")).toContainText("The 1:00 never reached Outlook");
      const people = toy(page, "Meet the people");
      for (const n of ["Priya", "Marcus", "Dana", "Gwen", "Jordan", "Sam"]) await people.getByRole("button", { name: n }).click();
      await expect(people.getByText("6 of 6 met")).toBeVisible();
      await finish(page, `larkspur-${width}`);
    });
  });
}

test("with reduced motion, playing jumps straight to the result", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/m/u3-scaling-yourself/01-the-trust-ladder");
  const t = toy(page, "Fifty runs");
  await t.getByRole("button", { name: "Run it 50 times" }).click();
  await expect(t.getByText("Run 50 of 50")).toBeVisible({ timeout: 1000 });
  await context.close();
});
