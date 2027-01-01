import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Plan the first quarter" and "Plan the second quarter" (P1.4): lose each, then win each, with the keyboard, on a phone and a desktop.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`bets: choose, learn and stop (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/p1-how-ai-is-changing-product/04-choose-what-to-build");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Plan the first quarter", exact: true });
    const status = t.getByRole("status");
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(600); await t.screenshot({ path: `${SHOTS}/bets-${width}-${n}.png` }); } };
    const pick = async (name: RegExp) => {
      const b = t.getByRole("button", { name });
      await b.press("Enter");
      await expect(b).toHaveAttribute("aria-pressed", "true");
    };
    const start = (month: string) => t.getByRole("button", { name: `Start ${month}` }).press("Enter");

    await shot("start");
    await clean(page);
    await expect(t.getByRole("button", { name: "Start January" })).toBeDisabled();

    // The exciting demo first: Brightpath leaves, and one customer uses the assistant.
    await pick(/^Build it this month 3 weeks ?: Jordan's/);
    await expect(t.getByRole("button", { name: /^Build it this month 3 weeks ?: Let clients/ })).toBeDisabled();
    await start("January");
    await expect(t.getByRole("heading", { name: "The end of January: what you've learned" })).toBeFocused();
    await expect(status).toContainText("Brightpath didn't renew");
    await pick(/^Carry on this month 3 weeks ?: Jordan's/);
    await start("February");
    await pick(/^Build it this month 3 weeks ?: Save answers/);
    await start("March");
    await expect(status).toContainText("You lost your biggest customer.");
    await shot("lost");
    await t.getByRole("button", { name: "Plan it again" }).press("Enter");
    await expect(t.getByRole("heading", { name: "December: four ideas" })).toBeFocused();

    // Start the fix, then stop it half built when the news changes what it's worth.
    await pick(/^Build it this month 3 weeks ?: Finish the Outlook/);
    await pick(/^Try a plain page/);
    await start("January");
    await expect(status).toContainText("moving to a newer Outlook server in the middle of March");
    await shot("january");
    await clean(page);
    await pick(/^Build it this month 3 weeks ?: Let clients/);
    await start("February");
    await expect(status).toContainText("You stopped the Outlook fix");
    await pick(/^Carry on this month 3 weeks ?: Let clients/);
    await start("March");
    await expect(t.getByRole("heading", { name: "March 31: how it turned out" })).toBeFocused();
    await expect(status).toContainText("A good quarter: clients can move their own appointments.");
    await expect(t).toContainText("45 new customers gave up");
    await expect(t).toContainText("Good quarters you've found: 1 of 3");
    await shot("good");
    await clean(page);
  });
}

for (const width of [1280, 390]) {
  test(`second quarter: no again and yes to everything both lose (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/p1-how-ai-is-changing-product/04-choose-what-to-build");
    await page.waitForLoadState("networkidle");
    const t = page.getByRole("region", { name: "Plan the second quarter", exact: true });
    const status = t.getByRole("status");
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(600); await t.screenshot({ path: `${SHOTS}/bets-next-${width}-${n}.png` }); } };
    /** Plans one month and starts it. */
    const month = async (name: string, ...picks: RegExp[]) => {
      for (const p of picks) {
        const b = t.getByRole("button", { name: p });
        await b.press("Enter");
        await expect(b).toHaveAttribute("aria-pressed", "true");
      }
      await t.getByRole("button", { name: `Start ${name}` }).press("Enter");
    };
    const again = async () => {
      await t.getByRole("button", { name: "Plan it again" }).press("Enter");
      await expect(t.getByRole("heading", { name: "The end of March: three ideas" })).toBeFocused();
    };
    await shot("start");

    // No again: go by the number of requests.
    await month("April", /: Stop sending/);
    await expect(status).toContainText("You don't have a date for them.");
    await month("May", /^Build it this month.*: Color/);
    await expect(status).toContainText("Two of the three customers that tried the assistant have moved");
    await month("June", /^Carry on.*: Color/);
    await expect(status).toContainText("You said no again, and this time it was a mistake.");
    await shot("no");
    await again();

    // Yes to everything.
    await month("April", /^Build all of it/);
    await month("May", /^Carry on this month with all of it/);
    await month("June", /^Carry on this month with all of it/);
    await expect(status).toContainText("You said yes to all of it, and customers got none of it.");
    await shot("everything");
    await again();

    // The evidence is there to find, and it points to a small version with a date.
    const did = t.locator("summary", { hasText: "What customers did: Jordan's AI assistant" });
    await did.press("Enter");
    await expect(t.getByText("All three customers used the hand-run version every working day")).toBeVisible();
    await shot("evidence");
    await clean(page);
    await month("April", /^Build a small version/, /^Agree what result/);
    await expect(t.getByRole("heading", { name: "The end of April: what you've learned" })).toBeFocused();
    await shot("april");
    await month("May", /^Carry on this month.*: Jordan's/, /^Add a “New client” label/);
    await expect(status).toContainText("All three customers that tried it are staying");
    await month("June", /: Stop sending/);
    await expect(status).toContainText("A good quarter: you said yes to the AI, and you know how it went.");
    await expect(t).toContainText("It moved 81 appointments in June");
    await shot("good");
    await clean(page);
  });
}
