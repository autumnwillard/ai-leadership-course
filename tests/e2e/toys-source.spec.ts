import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Find the cause, then ask again" (U3.5): fix it in the wrong place, then at the source, with the keyboard.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`source: only a fix in the files lasts (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u3-scaling-yourself/05-debug-a-bad-session");
    await page.waitForLoadState("networkidle");
    await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const t = page.getByRole("region", { name: "Find the cause, then ask again", exact: true });
    const status = t.getByRole("status");
    const main = t.locator(".toy-source-wire button").first();
    const btn = (name: string) => t.getByRole("button", { name });
    const good = t.locator('.toy-source-mail[data-state="good"]');
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(900); await t.screenshot({ path: `${SHOTS}/source-${width}-${n}.png` }); } };

    // Corrected in the chat: this week is right, and the mistake is back in every new session.
    await btn("Correct it in the chat").press("Enter");
    await expect(good).toHaveCount(1);
    await expect(main).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(status).toContainText("you can't count on that fix");
    await expect(good).toHaveCount(1);
    await shot("chat");

    // A second line that disagrees with the first.
    await btn("The way in is the main door on Harbor Street. + Add this").press("Space");
    await main.press("Enter");
    await expect(status).toContainText("picks one each time");
    await expect(good).toHaveCount(3);
    await shot("clash");

    await btn("Undo my changes").press("Enter");
    await expect(main).toBeFocused();
    await btn("The way in is the side door on Mill Road. Cross out").press("Enter");
    await main.press("Enter");
    await expect(status).toContainText("That fixed it.");
    await shot("won-1");

    await page.keyboard.press("Enter"); // on to problem 2
    await btn("Remind families to bring a swim cap. + Add this").press("Enter");
    await main.press("Enter");
    await expect(status).toContainText("a padlock");
    await shot("copied");
    await btn("Say what to bring. The list is in pool-notes.md. + Add this").press("Enter");
    await main.press("Enter");
    await expect(status).toContainText("That fixed it.");
    await shot("won-2");

    await page.keyboard.press("Enter"); // on to problem 3, where an old rule makes it stop and ask
    await btn("Answer it in the chat").press("Enter");
    await btn("Don't ask me so many questions. + Add this").press("Enter");
    await main.press("Enter");
    await expect(status).toContainText("One is ready and two aren't");
    await expect(t.getByText("✕ Not written")).toHaveCount(2);
    await clean(page);
    await shot("asking");
    await btn("Undo my changes").press("Enter");
    await btn("Never state a day, a time or a rule without asking me first. Cross out").press("Enter");
    await main.press("Enter");
    await expect(status).toContainText("That fixed it.");
    await shot("won-3");
    await expect(btn("Play again")).toBeFocused();
    await clean(page);
  });
}
