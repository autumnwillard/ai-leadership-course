import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

// U2.3: fill in the email to Ingrid with the keyboard, wrong ways first, then check the reply and write a request.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  // Next drops the page title for a moment while it refreshes, so scan again if that's when we looked.
  await expect(async () => {
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  }).toPass({ timeout: 20_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

// Wait for focus to settle after each press, or it can take the next one.
async function press(on: Locator) {
  await on.press("Enter");
  await on.page().evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

for (const width of [1280, 390]) {
  test(`U2.3: an email that answers its reader (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u2-your-work-with-agents/11-email-and-updates");
    await page.waitForLoadState("networkidle");
    const t = page.getByRole("region", { name: "Write to Ingrid", exact: true });
    const status = t.getByRole("status");
    const tell = (fact: RegExp) => press(t.getByRole("button", { name: fact }));
    const cut = (text: RegExp) => press(t.getByRole("button", { name: text }));
    const shot = async (on: Locator, n: string) => {
      if (!SHOTS) return;
      await on.scrollIntoViewIfNeeded();
      await page.waitForTimeout(900);
      await on.screenshot({ path: `${SHOTS}/inbox-${width}-${n}.png`, style: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    };

    await expect(status).toContainText("When will I get it?");
    await shot(t, "first");

    // Tell it everything, and the plan for her board ends up where she doesn't read.
    for (let n = 7; n > 0; n--) {
      const facts = t.getByRole("button", { name: /^Tell the AI/ });
      await expect(facts).toHaveCount(n);
      await press(facts.first());
      if (n > 1) await expect(facts.first()).toBeFocused();
    }
    await expect(t.getByRole("heading", { name: /To Ingrid/ })).toBeFocused();
    await expect(t.getByText("she stops reading here")).toBeVisible();
    await expect(status).toContainText("stopped before the end");
    await shot(t, "everything");

    // Cut until it works. The button that takes its place gets focus.
    await cut(/^Cut: Thank you/);
    await expect(t.getByRole("button", { name: /^Cut: The loans export won't/ })).toBeFocused();
    await cut(/^Cut: Omar/);
    await cut(/^Cut: The export runs/);
    await expect(status).toContainText("one line bothers her");
    await cut(/^Cut: I'm not able/);
    await expect(status).toContainText("passes it on to her board");
    await expect(t.getByRole("button", { name: /^Tell the AI/ })).toHaveCount(3);
    await shot(t, "won");
    await clean(page);

    // Cutting alone never answers her.
    await press(t.getByRole("button", { name: "Start again" }));
    await cut(/^Cut: I wanted to tell you/);
    await tell(/due January 29/);
    await expect(status).toContainText("Why is it late again?");

    // The reply that decides things for you.
    const f = page.getByRole("figure", { name: /Which lines would you stop/ });
    await press(f.getByRole("button", { name: /launch on the 21st/ }));
    await expect(f.getByRole("status")).toContainText("1 of 3");
    await press(f.getByRole("button", { name: "Show every note" }));
    await expect(f.getByRole("status")).toContainText("3 of 3");
    await shot(f, "reply");

    await expect(page.getByRole("textbox", { name: "Your answer" })).toBeVisible();
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/inbox-${width}-page.png`, fullPage: true });
    await clean(page);
  });
}
