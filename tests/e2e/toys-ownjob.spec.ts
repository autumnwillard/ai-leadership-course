import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

// U0.1, the first lesson: pick a job and copy its request, then fix the reply to Ines with the
// keyboard, vague messages first, on a desktop and a phone, with axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });
test.use({ permissions: ["clipboard-read", "clipboard-write"] });

async function clean(page: Page) {
  // Next drops the page title for a moment while it refreshes, so scan again if that's when we looked.
  await expect(async () => {
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  }).toPass({ timeout: 20_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

async function key(on: Locator, k: "Enter" | "Space" | "ArrowRight") {
  await on.press(k);
  await on.page().evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

for (const width of [1280, 390]) {
  test(`U0.1: pick a job, then fix a draft (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u0-start-here/04-do-one-of-your-own-jobs");
    await page.waitForLoadState("networkidle");
    const shot = async (on: Locator, name: string) => {
      if (!SHOTS) return;
      await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
      await page.waitForTimeout(900);
      await on.screenshot({ path: `${SHOTS}/ownjob-${width}-${name}.png` });
    };

    const jobs = page.getByRole("region", { name: "What do you have to do this week?" });
    const copy = jobs.getByRole("button", { name: "Copy the request" });
    await key(jobs.getByRole("radio", { name: "Answer a hard email" }), "ArrowRight");
    await expect(jobs.getByRole("radio", { name: "Get ready for a meeting" })).toBeChecked();
    await expect(jobs).toContainText("Every number.");
    await key(copy, "Enter");
    await expect(jobs.getByRole("status")).toContainText("Paste it into your chatbot");
    await expect(jobs.getByRole("button", { name: "Copied" })).toBeFocused();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^Help me get ready for a meeting about \[what it's about\][\s\S]*no more than two questions\.$/);
    await shot(jobs, "picker");
    // Another job has its own request, and that one isn't copied yet.
    await key(jobs.getByRole("radio", { name: "Get ready for a meeting" }), "ArrowRight");
    await expect(copy).toBeVisible();
    await expect(jobs.getByRole("status")).toBeEmpty();

    const toy = page.getByRole("region", { name: "Get a reply you could send to Ines" });
    const say = toy.getByRole("status");
    const line = (name: string | RegExp) => key(toy.getByRole("checkbox", { name }), "Space");
    const send = () => key(toy.getByRole("button", { name: "Send it" }), "Enter");
    await expect(toy.getByRole("button", { name: "Send it" })).toBeDisabled();
    await shot(toy, "first");
    await line("Make it better.");
    await line("It's too vague.");
    await expect(toy.getByRole("checkbox", { name: /something to tell Paul/ })).toBeDisabled();
    await send();
    await expect(say).toContainText("still doesn't know any more");
    await expect(toy.getByText("a promise you never made")).toHaveCount(2); // the first draft and this one
    await shot(toy, "vague");
    await line("It's too vague.");
    await line(/Tell Ines when/);
    await send();
    await expect(say).toContainText("What can she tell him?");
    await line(/Tell Ines when/);
    await line(/something to tell Paul/);
    await send();
    await expect(say).toContainText("when will she get the whole budget?");
    await line("Make it better.");
    await line(/Tell Ines when/);
    await send();
    await expect(say).toContainText("You could send that.");
    await expect(toy.getByRole("button", { name: "Send it" })).toBeFocused();
    await shot(toy, "won");

    await expect(toy.getByText("a promise you never made")).toHaveCount(1);

    const figure = page.getByRole("figure", { name: /three yeses/ });
    await figure.scrollIntoViewIfNeeded();
    await shot(figure, "figure");
    await clean(page);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/ownjob-${width}-page.png`, fullPage: true });
  });
}
