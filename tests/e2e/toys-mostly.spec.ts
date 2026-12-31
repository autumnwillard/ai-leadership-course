import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "The mostly fine feature" (CAP.3): blame the obvious customer, follow the leads, lose a month, then reach two good endings, by keyboard, on a phone and a desktop, then axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`mostly: read, pin, prove it, then plan ten days (${width}px)`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/capstones/03-the-mostly-fine-feature");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const t = page.getByRole("region", { name: "The mostly fine feature", exact: true });
    const status = t.getByRole("status");
    const shot = async (n: string, what = t) => { if (SHOTS) { await page.waitForTimeout(500); await what.screenshot({ path: `${SHOTS}/mostly-${width}-${n}.png` }); } };
    const press = (name: string | RegExp) => t.getByRole("button", { name }).press("Enter");
    const read = async (name: string) => {
      await t.locator(".desk-files").getByRole("button", { name }).press("Enter");
      await expect(t.getByRole("heading", { name })).toBeFocused();
      if (SHOTS) await shot(`doc-${name.replace(/\W+/g, "-")}`, t.locator(".desk-doc"));
    };
    const pin = async (text: string) => {
      const b = t.locator(".desk-doc").getByRole("button", { name: text });
      await b.press("Enter");
      await expect(b).toHaveAttribute("aria-pressed", "true");
    };
    const proves = async (text: string, point: string) => {
      await t.getByRole("group", { name: `This shows: ${text}` }).getByRole("button", { name: point }).press("Enter");
    };
    const tick = (name: string | RegExp) => t.getByRole("checkbox", { name }).press("Space");
    await t.scrollIntoViewIfNeeded();
    if (SHOTS) await page.waitForTimeout(1500); // the step fades in
    await shot("start");

    // Follow the loudest voices: Brightpath, and the cheaper model.
    await expect(t.getByRole("button", { name: "Go to the meeting" })).toBeDisabled();
    await read("Dev's bill, by customer");
    await expect(status).toHaveText("New on your desk: One Brightpath draft, try by try.");
    await pin("Brightpath is a quarter of the bill");
    await read("Sam's complaints");
    await pin("11 of the 14 complaints");
    await read("Marcus's test of a cheaper model");
    await pin("both models passed only 40");
    await press("Go to the meeting");
    await expect(t.getByRole("heading", { name: "Gwen has three questions" })).toBeFocused();
    await proves("Brightpath is a quarter", "Where the extra money goes");
    await proves("At customers with several", "Why that happens");
    await proves("11 of the 14", "What could hurt somebody");
    await press("Answer Gwen");
    await expect(status).toContainText("0 of 3 answered.");
    await expect(status).toContainText("Who or what is the rest?");
    await expect(status).toContainText("So it isn't the model.");
    await shot("doubts");

    // There are five hours left, enough to follow both leads.
    await press(/^Back to the desk \(5 hours left\)$/);
    await read("The 1,000 replies behind the 91%");
    await t.getByRole("radio", { name: "Both" }).press("Space");
    await expect(t.locator(".mostly-marks").filter({ hasText: "32 of 80" })).toBeVisible();
    await shot("sorted", t.locator(".desk-doc"));
    await expect(status).toContainText("The 20 replies about health");
    await read("One Brightpath draft, try by try");
    await pin("Nobody tells the AI");
    await read("The 20 replies about health");
    await pin("12 of the 20 told the client");
    await expect(t.locator(".desk-files").getByRole("button", { name: "A call with Brightpath" })).toBeDisabled();
    await read("Dev's bill, by customer"); // free the second time
    await pin("The 40 most expensive customers");
    await shot("desk");
    await t.locator(".desk-doc").getByRole("button", { name: "Brightpath is a quarter of the bill" }).press("Enter");
    await press("Go to the meeting");
    await proves("The 40 most expensive", "Where the extra money goes");
    await proves("Nobody tells the AI", "Why that happens");
    await proves("12 of the 20", "What could hurt somebody");
    await shot("prove");
    await press("Answer Gwen");
    await expect(t.getByRole("heading", { name: "What should the team do?" })).toBeFocused();

    // Better answers to questions it shouldn't answer.
    await press("See the next month");
    await expect(status).toHaveText("Choose at least one thing for the team to do.");
    await tick(/Give the AI the client's own clinic/);
    await tick(/articles about health/);
    await tick(/Stop after two tries/);
    await expect(t.getByRole("checkbox", { name: /Sort the texts first/ })).toBeDisabled();
    await t.getByRole("radio", { name: /Two of us read/ }).press("Space");
    await shot("plan");
    await press("See the next month");
    await expect(status).toHaveText("Better answers to questions it shouldn't answer");
    await expect(t.getByRole("link", { name: "P5.1" })).toBeVisible();
    await shot("bad");

    await press("Change the plan");
    await tick(/articles about health/);
    await tick(/Sort the texts first/);
    await press("See the next month");
    await expect(status).toHaveText("Fixed at the cause");
    await shot("fix");

    await press("Change the plan");
    await tick(/Give the AI the client's own clinic/);
    await tick(/Stop after two tries/);
    await tick(/No drafts about moving/);
    await tick(/No drafts for texts like/);
    await tick(/Use the cheaper model for opening/);
    await press("See the next month");
    await expect(status).toHaveText("It does less, and what it does is right");
    await shot("narrow");

    // Further down: the score doesn't notice the 20 replies about health.
    const score = page.getByRole("figure", { name: /What moves the score/ });
    await score.getByRole("checkbox", { name: /health replies/ }).press("Space");
    await expect(score.getByRole("status")).toContainText("91%906 of 1,000");
    await score.getByRole("checkbox", { name: /Leave out/ }).press("Space");
    await expect(score.getByRole("status")).toContainText("85%510 of 600");
    await shot("score", score);
    if (SHOTS) await shot("cause", page.getByRole("figure", { name: /One missing fact/ }));
    await clean(page);
    await press("Start the day over");
    await expect(t.getByText("8 hours left")).toBeVisible();
    await read("The 1,000 replies behind the 91%");
    await clean(page);
    expect(errors).toEqual([]);
  });
}
