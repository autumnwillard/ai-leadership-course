import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Give Gwen an answer by Friday" (P1.1): lose, go back and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`week: hours freed pay for the answer (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/p1-how-ai-is-changing-product/01-what-got-cheap-what-got-scarce");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Give Gwen an answer by Friday", exact: true });
    const status = t.getByRole("status");
    const press = (name: string | RegExp) => t.getByRole("button", { name, exact: true }).press("Enter");
    const job = (name: RegExp) => t.getByRole("radiogroup", { name });
    const handOver = async (name: RegExp) => { await job(name).getByRole("radio", { name: "Keep" }).press("ArrowRight"); };
    const shot = async (n: string) => {
      if (!SHOTS) return;
      await page.setViewportSize({ width, height: 3200 }); // tall, so the sticky bars stay out of the picture
      await page.waitForTimeout(900);
      await t.screenshot({ path: `${SHOTS}/week-${width}-${n}.png` });
      await page.setViewportSize({ width, height: 900 });
    };

    // Fill the freed hours with more screens: plenty made, no answer.
    await expect(status).toContainText("1 hour free");
    await shot("start");
    await handOver(/customer messages/);
    await handOver(/new feature/);
    await expect(status).toContainText("5 hours free");
    for (let i = 0; i < 5; i++) await press(/design another setup screen/);
    await expect(status).toContainText("0 hours free");
    await expect(t.getByRole("button", { name: /Call Ellis/ })).toBeDisabled();
    await press("Tell Gwen you don't know yet");
    await expect(status).toContainText("still doesn't have the reason");
    await expect(t.getByRole("heading", { name: "Friday", exact: true })).toBeFocused();
    await expect(t.getByText("You have 5 new setup screens")).toBeVisible();
    await shot("lost");

    // Half the reason, and a job that shouldn't have been handed over.
    await press("Start the week over");
    await press(/Call Ellis/);
    await expect(t.getByRole("heading", { name: "Ellis" })).toBeFocused();
    await handOver(/customer messages/);
    await handOver(/new feature/);
    await handOver(/next quarter/);
    await press(/: Try the setup yourself/);
    await expect(status).toContainText("a new idea to try");
    await shot("board");
    await press(/Ellis had to stop/);
    await press("Tell Gwen");
    await expect(t.getByText("why don't they come back and finish?")).toBeVisible();
    await expect(t.getByText("What slipped this week")).toBeVisible();
    await clean(page);
    await shot("half");

    await press("Go back to Thursday");
    await press(/Try it again/);
    await press(/If you close the setup/);
    await job(/next quarter/).getByRole("radio", { name: "Hand over" }).press("ArrowLeft");
    await expect(status).toContainText("0 hours free");
    await clean(page);
    await shot("ready");
    await press("Tell Gwen");
    await expect(status).toHaveText("Gwen has the reason.");
    await clean(page);
    await shot("won");
  });
}
