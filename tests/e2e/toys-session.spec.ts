import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Host Theo's session" (L1.3): a bad meeting, then a good one, by keyboard, on a desktop and a phone, with axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`session: put Theo on trial, then host it well (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/m/l1-leading-adoption/03-show-your-session");
    await page.waitForLoadState("networkidle");
    const t = page.getByRole("region", { name: "Host Theo's session", exact: true });
    const status = t.getByRole("status");
    const shot = async (n: string) => {
      if (!SHOTS) return;
      await page.waitForTimeout(600);
      const s = await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
      await t.screenshot({ path: `${SHOTS}/session-${width}-${n}.png` });
      await s.evaluate((e) => (e as Element).remove());
    };
    const press = async (name: string | RegExp, heading: string | RegExp) => {
      await t.getByRole("button", { name }).press("Enter");
      await expect(t.getByRole("heading", { name: heading })).toBeFocused();
    };

    await shot("start");
    await press(/miles ahead/, "Theo is ready.");
    await press("Start the session", "Stop here, or keep watching?");
    await press("Keep watching", "Stop here, or keep watching?");
    await press("Stop here and ask", "What do you ask?");
    await press(/without checking it/, "Theo is waiting to go on.");
    await expect(status).toContainText("I was going to check it later.");
    await expect(t.getByText("Theo wants this to be over")).toBeVisible();
    await expect(t.getByText("1 stop left")).toBeVisible();
    await shot("mid");
    await press("Keep watching", "Stop here, or keep watching?");
    await press("Stop here and ask", "What do you ask?");
    await press(/stop at that name/, "Theo is waiting to go on.");
    await expect(status).toContainText("I just happened to see it.");
    await press("Keep watching", "Stop here, or keep watching?");
    await expect(t.getByRole("button", { name: "Stop here and ask" })).toHaveCount(0);
    await press("Finish the session", "What does the team write down?");
    await expect(t.getByRole("button", { name: /checklist for slides/ })).toHaveCount(0); // nobody said it
    await press(/A reminder to everybody/, /host it again/);
    await expect(status).toContainText("It felt like a test");
    await shot("lost");
    await clean(page);

    await press("Host it again", "How do you open the meeting?");
    await press(/I'll go first/, "Theo is ready.");
    await press("Start the session", "Stop here, or keep watching?");
    await press("Keep watching", "Stop here, or keep watching?");
    await press("Keep watching", "Stop here, or keep watching?");
    await press("Stop here and ask", "What do you ask?");
    await shot("ask");
    await press(/stop at that name/, "Theo is waiting to go on.");
    await expect(status).toContainText("They're our biggest customer");
    await shot("talk");
    await press("Keep watching", "Stop here, or keep watching?");
    await press("Stop here and ask", "What do you ask?");
    await press(/differently next time/, "Theo is waiting to go on.");
    await press("Finish the session", "What does the team write down?");
    await expect(t.getByRole("button", { name: /instructions your agents read/ })).toBeVisible();
    await shot("keep");
    await press(/checklist for slides/, /host it again/);
    await expect(status).toContainText("Somebody else catches a wrong number");
    await shot("won");
    await clean(page);
  });
}
