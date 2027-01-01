import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

// U4.5: play the three toys with the keyboard, wrong ways first, on a phone and a desktop, then run axe.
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

// The toys move focus one frame after a change. Wait for that, or it can take the next key press.
async function key(on: Locator, k: "Enter" | "Space") {
  await on.press(k);
  await on.page().evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

for (const width of [1280, 390]) {
  test(`U4.5: one AI step, marked examples and new messages (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/u4-build-with-ai/05-put-ai-in-what-you-build");
    await page.waitForLoadState("networkidle");
    const toy = (name: string) => {
      const t = page.getByRole("region", { name, exact: true });
      return {
        t,
        status: t.getByRole("status"),
        press: (b: string | RegExp) => key(t.getByRole("button", { name: b }), "Enter"),
        shot: async (n: string) => { if (SHOTS) { await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" }); await page.waitForTimeout(900); await t.screenshot({ path: `${SHOTS}/aistep-${width}-${n}.png` }); } },
      };
    };

    // Which step needs AI.
    const job = toy("Give AI the right part of the job");
    await job.press("Run 100 messages");
    await expect(job.status).toContainText("3 steps are in the wrong hands");
    await job.shot("job-all-ai");
    for (const s of [/Collect/, /phone/, /in order/]) await key(job.t.getByRole("group", { name: s }).getByRole("radio", { name: "Program" }), "Space");
    await job.press("Run 100 messages");
    await expect(job.status).toContainText("only one step uses AI");
    await job.shot("job-won");

    // Marking: two tickets have plain mistakes in them.
    const std = toy("Decide what a good ticket is");
    const mark = (id: number, m: string) => key(std.t.getByRole("group", { name: `Your mark for ticket ${id}`, exact: true }).getByRole("button", { name: m }), "Enter");
    for (let id = 1; id <= 8; id++) await mark(id, "✓ Good");
    await std.press("Compare with Tomas");
    await expect(std.status).toContainText("Look again at 2 tickets");
    await expect(std.t.getByRole("heading", { name: /Ticket 3/ })).toBeFocused();
    await std.shot("marks");
    await mark(3, "✕ Not good");
    await mark(5, "✕ Not good");
    await std.press("Compare with Tomas");
    await expect(std.t.getByRole("heading", { name: "You and Tomas agree on 5 of 8" })).toBeFocused();
    await expect(std.status).toBeEmpty();
    await std.shot("settle");

    // Leaving one to the AI doesn't settle it.
    const rule = (q: RegExp, o: RegExp) => key(std.t.getByRole("group", { name: q }).getByRole("radio", { name: o }), "Space");
    await rule(/guess/, /^Yes/);
    await rule(/feels/, /^Let the AI/);
    await rule(/mention/, /^No/);
    await std.press("Build it with these rules");
    await expect(std.status).toContainText("only agree on 7 of 8");
    await std.shot("unsettled");
    await expect(std.t.getByText("Guess: worn peg.")).toBeVisible();
    await rule(/feels/, /^No/);
    await expect(std.status).toContainText("the same mark");
    await rule(/guess/, /^No/);
    await expect(std.t.getByText("Guess: worn peg.")).toHaveCount(0);
    await rule(/mention/, /^Yes/);
    await expect(std.t.getByText("Also mentioned: one stand wobbles.")).toBeVisible();
    await std.shot("settled");
    await clean(page);

    // Misses: pasting the answers looks perfect until there are new messages.
    const miss = toy("Get it good enough to use");
    const change = (n: RegExp) => key(miss.t.getByRole("checkbox", { name: n }), "Space");
    await miss.shot("first");
    await change(/Paste/);
    await miss.press("Run the ten again");
    await expect(miss.status).toContainText("All ten are right now");
    await miss.press("Try ten new messages");
    await expect(miss.status).toContainText("5 of 10 on new messages");
    await miss.shot("pasted");
    await change(/Paste/);
    await change(/two rules/);
    await change(/earlier repairs/);
    await expect(miss.t.getByRole("checkbox", { name: /stronger model/ })).toBeDisabled();
    await miss.press("Run the ten again");
    await miss.press("Try ten new messages");
    await expect(miss.t.getByRole("heading", { name: "Ten new messages: 9 of 10 right" })).toBeFocused();
    await expect(miss.status).toContainText("you can start using it");
    await miss.shot("won");
    await clean(page);

    // The answers are saved, so the second run already shows them.
    if (width === 1280) for (const [q, a] of [[/hotel reviews/, /Decide when a single complaint/], [/food bank/, /Start using it/]] as const) {
      const c = page.locator("fieldset", { hasText: q, has: page.getByRole("button", { name: "Check answer" }) });
      await c.locator("label", { hasText: a }).click();
      await c.getByText("Sure", { exact: true }).click();
      await c.getByRole("button", { name: "Check answer" }).click();
    }
    await expect(page.getByText("It passed the score that you chose")).toBeVisible();
    if (SHOTS) { const f = page.getByRole("figure", { name: /The step keeps changing/ }); await f.screenshot({ path: `${SHOTS}/aistep-${width}-figure.png` }); await page.screenshot({ path: `${SHOTS}/aistep-${width}-page.png`, fullPage: true }); }
    await clean(page);
  });
}
