import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Make it good by Saturday" (U4.4): a vague message makes it worse, clear ones fix it, and the last evening isn't needed. By keyboard.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`rounds: use it, say it badly, say it well, stop (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u4-build-with-ai/04-make-it-good");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Make it good by Saturday", exact: true });
    const head = t.getByRole("heading", { level: 4 });
    const status = t.getByRole("status");
    const press = (name: string | RegExp) => t.getByRole("button", { name }).press("Enter");
    const choose = (name: string | RegExp) => t.getByRole("radio", { name }).press("Space");
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(400); await t.screenshot({ path: `${SHOTS}/rounds-${width}-${n}.png` }); } };
    /** One short line of people. */
    const queue = async (find: string, note: string, search?: string) => {
      await expect(head).toContainText(find);
      if (search) await t.getByRole("textbox", { name: "Last name" }).fill(search);
      await press(`Mark as collected: ${find}`);
      await press("Next person");
      await press("7 boxes");
      await press("Next person");
      await expect(head).toContainText(note);
      await press(`Mark as collected: ${note}`);
      await press("Next person");
      await press("Yes, they have it");
      await press("See what you noticed");
      await expect(head).toBeFocused();
    };

    // The figure above it: three looks, or three approaches.
    const figure = page.getByRole("figure", { name: /Ask for different ideas/ });
    await figure.getByRole("radio", { name: "Three approaches" }).press("Space");
    await expect(figure).toContainText("They show you");
    if (SHOTS) { await figure.scrollIntoViewIfNeeded(); await page.waitForTimeout(700); await figure.screenshot({ path: `${SHOTS}/approaches-${width}.png` }); }

    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    await t.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700); // the step fades in
    await shot("start");
    await clean(page);
    // The first person isn't on the screen until you scroll.
    await expect(t.getByRole("button", { name: "Mark as collected: Tobi Okafor" })).not.toBeInViewport();
    await press("Mark as collected: Lee Park");
    await expect(status).toContainText("Tobi Okafor is still waiting");
    await queue("Tobi Okafor", "Ada Bell");
    await expect(t.getByText("You nearly gave eggs to Ada, who's allergic.")).toBeVisible();
    await shot("noticed");
    await clean(page);

    // A vague message gets a nicer page with the same problems.
    await press("Tell the agent what to change");
    await expect(t.getByRole("button", { name: "Send it" })).toBeDisabled();
    await choose("It feels a bit cluttered.");
    await choose("Please make it cleaner and more modern.");
    await shot("tell");
    await clean(page);
    await press("Send it");
    await expect(head).toContainText("version 2");
    await shot("vague");
    await clean(page);
    await press("Try version 2");
    await queue("Ruth Whitlock", "Eve Moss");
    await press("Use it on Saturday");
    await expect(head).toContainText("Two things went wrong");
    await shot("lost");
    await clean(page);

    await press("Try the week again");
    await queue("Tobi Okafor", "Ada Bell");
    await press("Tell the agent what to change");
    await choose(/^I nearly gave a box with eggs/);
    await choose("I need to know that before I hand over the box.");
    await t.getByRole("checkbox", { name: "The weather" }).press("Space");
    await t.getByRole("checkbox", { name: "The chart of past weeks" }).press("Space");
    await press("Send it");
    await shot("eggs");
    await press("Try version 2");
    await queue("Ruth Whitlock", "Eve Moss");
    await press("Tell the agent what to change");
    await expect(t.getByRole("radio", { name: /eggs/ })).toHaveCount(0); // that one is solved
    await choose(/every tick was gone/);
    await choose(/should still be there/);
    await press("Send it");
    await press("Try version 3");
    await queue("Max Quintero", "Lee Park");
    await press("Tell the agent what to change");
    await choose(/scroll past most of the list/);
    await choose(/in a couple of seconds/);
    await press("Send it");
    await shot("search");
    await press("Try version 4");
    await queue("Tobi Okafor", "Ada Bell", "ok");
    await shot("good");
    await press("Use it on Saturday");
    await expect(head).toContainText("It was good.");
    await shot("won");
    await clean(page);
    await press("Start the week again");
    await expect(head).toContainText("Tobi Okafor");
  });
}
