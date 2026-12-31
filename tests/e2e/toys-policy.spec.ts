import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Fix the page, then test it" (J5.5): run the vague draft, then a page that's too long, then two good ones, all by keyboard, on a phone and a desktop.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

const LINES: [line: string, wording: RegExp, owner: string][] = [
  ["Customers' details", /tools on our approved list/, "sam"],
  ["What we send to customers", /Whoever sends it/, "sam"],
  ["Which tools, and whose account", /contractors included/, "you"],
  ["What an agent can change", /Agents start with permission to read/, "marcus"],
  ["When you aren't sure", /don't put the real thing in/, "marcus"],
  ["Decisions about people", /until Legal agrees how/, "you"],
  ["When we look at this page again", /every three months/, "you"],
];

for (const width of [1280, 390]) {
  test(`policy: a vague page, a long page, then two that work (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/j5-risk-and-governance/05-a-one-page-ai-policy");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    if (SHOTS) await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
    const t = page.getByRole("region", { name: "Fix the page, then test it", exact: true });
    const status = t.getByRole("status");
    const shot = async (n: string) => { if (SHOTS) { await page.waitForTimeout(1000); await t.screenshot({ path: `${SHOTS}/policy-${width}-${n}.png` }); } };
    const press = (name: string | RegExp) => t.getByRole("button", { name }).press("Enter");
    const run = async (title: string) => {
      await press("Run eight weeks");
      await expect(t.getByRole("heading", { name: "Eight weeks later" })).toBeFocused();
      await expect(status).toContainText(title);
    };
    await t.scrollIntoViewIfNeeded();
    if (SHOTS) await page.waitForTimeout(1500); // the step fades in
    await shot("start");
    await run("Everybody agreed with it, and nobody could use it");
    await expect(status).toContainText("helped in 0 of 7");
    await shot("vague");

    // Go straight from a week that went wrong to its line, then fix them all.
    await press(/^Change this line.*Customers' details/);
    await expect(t.getByRole("button", { name: /^Customers' details/ })).toBeFocused();
    await clean(page); // with a line open
    for (const [line, wording, owner] of LINES) {
      const row = t.getByRole("button", { name: new RegExp(`^${line}`) });
      if ((await row.getAttribute("aria-expanded")) === "false") await row.press("Enter");
      await t.getByRole("radio", { name: wording }).press("Space");
      await t.getByRole("combobox", { name: "Who owns it?" }).selectOption(owner);
    }
    await expect(status).toContainText("after the point where people stop reading");
    await expect(t.getByText("Most people stop reading here")).toBeVisible();
    await shot("long");
    await run("Most people never got to the end");
    await press("Back to the page");
    await expect(t.getByRole("heading", { name: "The page", exact: true })).toBeFocused();
    await t.getByRole("checkbox", { name: /Our AI principles/ }).press("Space");
    await expect(status).toContainText("People will read to the end.");
    await run("The page helped every time");
    await shot("full");

    await press("Back to the page");
    await press(/^What an agent can change/);
    await t.getByRole("radio", { name: "Leave this line out" }).press("Space");
    await run("A shorter page, and it still worked");
    await clean(page);
  });
}
