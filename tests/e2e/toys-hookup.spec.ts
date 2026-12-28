import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Set up a month of work" (U3.9): lose by pasting everything, lose by connecting everything, then win, with the keyboard.
const SHOTS = process.env.SHOT_DIR;
const LESSON = "/m/u3-scaling-yourself/09-choose-a-connection";
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`hookup: only two limited connections work (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(LESSON);
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Set up a month of work", exact: true });
    const main = t.locator(".toy-row button");
    const status = t.getByRole("status");
    const shot = async (n: string) => {
      if (!SHOTS) return;
      await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
      await page.waitForTimeout(500);
      await t.screenshot({ path: `${SHOTS}/hookup-${width}-${n}.png` });
    };
    /** Moves the choice in one group with an arrow key. */
    const pick = async (group: string | RegExp, option: string | RegExp, key = "ArrowRight", within = t) => {
      const g = within.getByRole(group === "Which one?" ? "group" : "radiogroup", { name: group });
      await g.getByRole("radio", { checked: true }).focus();
      await page.keyboard.press(key);
      await expect(g.getByRole("radio", { name: option })).toBeChecked();
    };
    const run = async () => {
      await main.press("Enter");
      await expect(main).toHaveText("Skip to the end");
      await page.keyboard.press("Enter");
      await expect(main).toHaveText(/setup$/);
      await expect(main).toBeFocused();
    };

    await run();
    await expect(status).toContainText("The month took 6 hours 55 minutes, and one thing went wrong.");
    await expect(t.getByText("The studio was booked twice")).toBeVisible();
    await shot("pasted-all");

    await page.keyboard.press("Enter"); // change the setup
    for (const j of [/Monday update/, /Room requests/, /Refund reasons/, /lighting contract/]) await pick(j, "Connect");
    await shot("connected-all-setup");
    await clean(page);
    await run();
    await expect(status).toContainText("6 things went wrong");
    await expect(t.getByText("A family lost their seats")).toBeVisible();
    await shot("connected-all");
    await clean(page);

    await page.keyboard.press("Enter");
    await pick(/lighting contract/, "Paste it in", "ArrowLeft");
    await expect(t.getByRole("region", { name: "Shared files" })).toHaveCount(0);
    const tickets = t.getByRole("region", { name: "Ticket system" });
    await expect(tickets.getByText("doesn't offer read-only access")).toBeVisible();
    await pick("Which one?", /company that runs your ticket system/, "ArrowDown", tickets);
    await pick("What can the agent do?", "Only read", "ArrowRight", tickets);
    const calendar = t.getByRole("region", { name: "Calendar" });
    await pick("What can the agent do?", "Only read", "ArrowRight", calendar);
    await pick("How much of it?", "Only the studio", "ArrowRight", calendar);
    await shot("best-setup");
    await main.press("Enter"); // this time, watch it to the end
    await expect(status).toContainText("The month took 1 hour 55 minutes, and nothing went wrong.", { timeout: 15_000 });
    await expect(main).toHaveText("Try another setup");
    await shot("won");
    await clean(page);
  });
}

test("hookup: with motion off, the month is over at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(LESSON);
  await page.waitForLoadState("networkidle");
  const t = page.getByRole("region", { name: "Set up a month of work", exact: true });
  await t.getByRole("button", { name: "Start the month" }).click();
  await expect(t.getByRole("status")).toContainText("one thing went wrong");
});
