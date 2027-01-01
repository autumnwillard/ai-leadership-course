import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

// U2.2: send the wrong follow-up, then an overcautious one, then the right one, with the keyboard, on a phone and a desktop.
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

// Wait for focus to settle, or it can take the next key press.
async function key(on: Locator, k: "Enter" | "Space") {
  await on.press(k);
  await on.page().evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

for (const width of [1280, 390]) {
  test(`U2.2: get ready for a meeting, and send a follow-up that's true (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u2-your-work-with-agents/10-meetings");
    await page.waitForLoadState("networkidle");
    const shot = async (on: Locator, n: string) => {
      if (!SHOTS) return;
      await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
      await page.waitForTimeout(1600); // the days arrive one after another
      await on.screenshot({ path: `${SHOTS}/followup-${width}-${n}.png` });
    };

    // What you tell the AI changes what it gives back.
    const prep = page.getByRole("figure", { name: /Tell it about December/ });
    await expect(prep.getByText(/land on the old page/)).toBeVisible();
    await shot(prep, "prep-invite");
    await key(prep.getByRole("radio", { name: "That, and what you know" }), "Space");
    await expect(prep.getByText(/prepared this time/)).toBeVisible();
    await expect(prep.getByText(/land on the old page/)).toHaveCount(0);
    await shot(prep, "prep-more");

    const toy = page.getByRole("region", { name: "Send the follow-up, then see the week it causes" });
    const status = toy.getByRole("status");
    const press = (name: string | RegExp) => key(toy.getByRole("button", { name }), "Enter");
    const rewrite = async (line: RegExp, to: RegExp) => {
      await press(line);
      await key(toy.getByRole("radio", { name: to }), "Space");
    };

    // Sending the draft as it is costs most of the next meeting.
    await shot(toy, "draft");
    await press("Send it");
    await expect(toy.getByRole("heading", { name: "The week after you sent it" })).toBeFocused();
    await expect(status).toContainText("you spend 20 of your 30 minutes");
    await expect(toy.getByText("Look again").first()).toBeVisible();
    await shot(toy, "sent");
    await clean(page);
    await press("Change the message");
    await expect(toy.getByRole("heading", { name: "Your follow-up message" })).toBeFocused();

    // Doubting something that was agreed doesn't work either.
    await rewrite(/^Decided: we switch off/, /^Still open: the switch-off/);
    await expect(status).toHaveCount(0);
    await shot(toy, "open-line");
    await rewrite(/^Oskar will write/, /^Nobody has the customer email/);
    await rewrite(/^Ines will put up/, /^Ines will hold/);
    await rewrite(/^Decided: from February 1/, /^Still open: should new/);
    await press("Send it");
    await expect(status).toContainText("One line didn't match");

    await rewrite(/^Still open: should new/, /^Decided: from February 1/);
    await press("Send it");
    await expect(status).toContainText("You have all 30 minutes");
    await expect(toy.getByText("Look again")).toHaveCount(0);
    await shot(toy, "won");
    await shot(page.getByRole("figure", { name: /Find the yes/ }), "yes");
    await clean(page);
    await press("Start over");
    await expect(toy.getByRole("button", { name: /^Oskar will write/ })).toBeVisible();

    if (SHOTS) await page.screenshot({ path: `${SHOTS}/followup-${width}-page.png`, fullPage: true });
  });
}
