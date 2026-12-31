import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Three conversations" (L1.5): an untrue comfort that costs you later, then a good talk with each person. By keyboard, with axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`talk: comfort Mina, then listen to all three (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/m/l1-leading-adoption/05-hard-conversations");
    await page.waitForLoadState("networkidle");
    const t = page.getByRole("region", { name: "Three conversations", exact: true });
    const status = t.getByRole("status");
    const shot = async (n: string) => {
      if (!SHOTS) return;
      await page.waitForTimeout(700);
      const s = await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
      await t.screenshot({ path: `${SHOTS}/talk-${width}-${n}.png` });
      await s.evaluate((e) => (e as Element).remove());
    };
    const say = async (name: RegExp, reply: string, heading: string | RegExp = /What do you say\?|What do you agree on\?/) => {
      await t.getByRole("button", { name }).press("Enter");
      await expect(status).toContainText(reply);
      await expect(t.getByRole("heading", { name: heading })).toBeFocused();
    };

    await shot("start");
    await t.getByRole("button", { name: /^Mina/ }).press("Enter");
    await expect(status).toContainText("Is there any point");
    await say(/job's safe/, "that really helps");
    await expect(status).toContainText("Trust went up");
    await say(/work you've sent in/, "I couldn't explain two of my four changes");
    await expect(t.getByText("What you found out:")).toBeVisible();
    await shot("told");
    await say(/good at a year from now/, "Working out why things break");
    await say(/one bug a week/, "Mina remembers what you promised", "What you said");
    await shot("promise");
    await clean(page);

    // The same start works out if you take the promise back.
    await t.getByRole("button", { name: "Talk to Mina again" }).press("Enter");
    await expect(t.getByRole("heading", { name: /What do you say/ })).toBeFocused();
    await say(/job's safe/, "that really helps");
    await say(/work you've sent in/, "I couldn't explain");
    await say(/in three years/, "But you just said it was safe.");
    await expect(status).toContainText("Trust went down");
    await say(/one bug a week/, "Mina finds the cause before the agent does", "What you said");
    await expect(t.getByRole("button", { name: /^Mina.*It went well/ })).toBeVisible();

    await t.getByRole("button", { name: /^Lena/ }).press("Enter");
    await say(/improve/, "People said that in the spring.");
    await shot("guarded");
    await say(/kept track/, "I didn't think anybody would want to see it.");
    await say(/anybody else/, "They'll tell you it's fine");
    await expect(t.getByRole("button", { name: /our rule for calendar changes/ })).toHaveCount(0);
    await say(/every AI-written change/, "Lena is the only gate", "What you said");
    await shot("lost");
    await t.getByRole("button", { name: "Talk to Lena again" }).press("Enter");
    await say(/worried you most/, "The calendar ones.");
    await say(/kept track/, "Nine of the forty had a serious mistake");
    await say(/happy with a change/, "can tell me why it's right");
    await say(/our rule for calendar changes/, "The team has a rule that Lena believes in", "What you said");
    await shot("won");
    await clean(page);

    await t.getByRole("button", { name: /^Raj/ }).press("Enter");
    await say(/read first/, "I haven't been through all of it");
    await say(/got you sending/, "That chart you showed us in September");
    await say(/Page 14/, "I should tell Dana I'm sorry");
    await shot("deals");
    await say(/New rule, for me too/, "Fewer documents, and people open them", "What you said");
    await clean(page);
  });
}
