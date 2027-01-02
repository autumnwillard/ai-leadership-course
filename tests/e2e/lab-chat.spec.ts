import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Labs with a chat version (`<InChat>`): the choice, the files, and "I can't run a terminal".
const SHOTS = process.env.SHOT_DIR;
const NAV = { timeout: 60_000 };
const LABS = [
  { path: "/m/u1-agent-craft/01-the-agent-loop-felt", name: "Watch an agent work", folder: "u1-1-agent-loop", files: ["notes/2026-10-27-planning.md", "notes/2026-10-29-eng-standup.md", "notes/2026-10-30-customer-call.md"] },
  { path: "/m/u1-agent-craft/02-goal-a-way-to-check-it", name: "Tell an agent what you want, and how to check it", folder: "u1-2-goal-and-check", files: ["context.md", "feedback/tickets.csv", "feedback/exit-survey.md", "feedback/sales-notes.md"] },
  { path: "/m/u2-your-work-with-agents/01-research-and-synthesis", name: "Check an agent's summary of customer feedback", folder: "u2-1-research-synthesis", files: ["context.md", "sources/tickets.csv", "sources/nps-comments.csv", "sources/interviews/2026-10-20-cobalt-legal.md", "sources/interviews/2026-10-22-harbor-physio.md", "sources/interviews/2026-10-27-oakline-salons.md"] },
  { path: "/m/u1-agent-craft/06-review-output-fast", name: "Check an agent's work in ten minutes", folder: "u1-4-review-output-fast", files: ["baseline/change-request.md", "before-and-after.txt", "agent-summary.md"] },
  { path: "/m/u2-your-work-with-agents/02-data-analysis", name: "Find out what's behind a number", folder: "u2-2-data-analysis", files: ["slack.md", "week-4-counts.md", "docs/release-note-onboarding-checklist.md", "docs/metric-definitions.md"] },
];
const TERMINAL_ONLY = "/m/u1-agent-craft/05-off-the-rails";

const inLab = (folder: string, f: string) => readFileSync(`labs/${folder}/${f}`, "utf8");
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

async function clean(page: Page) {
  // Next drops the page title for a moment while it refreshes, so scan again if that's when we looked.
  await expect(async () => {
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  }).toPass({ timeout: 20_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

async function key(on: Locator, k: string) {
  await on.press(k);
  await on.page().evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

async function shot(page: Page, lab: Locator, name: string) {
  if (!SHOTS) return;
  await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
  await lab.screenshot({ path: `${SHOTS}/${name}.png` });
}

test.beforeEach(async ({ context }) => {
  test.slow(); // first compiles under `next dev`
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
});

for (const width of [1280, 390])
  for (const { path, name, folder, files } of LABS)
    test(`${folder}: choose the chatbot, get the files (${width}px)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const lab = page.getByRole("region", { name, exact: true });
      const terminal = lab.getByRole("radio", { name: "In a terminal or an app" });
      const chat = lab.getByRole("radio", { name: "In a chatbot" });
      const setup = lab.getByRole("region", { name: "Setup · shell" });
      const all = lab.getByRole("button", { name: /^Copy all \d+ files$/ });

      await expect(terminal).toBeChecked(NAV);
      await expect(setup).toBeVisible();
      await expect(lab.getByText("Permission mode:")).toBeVisible();
      await expect(all).toBeHidden();

      // By keyboard: the arrow moves the choice, and the steps change with it.
      await terminal.focus();
      await key(terminal, "ArrowRight");
      await expect(chat).toBeChecked();
      await expect(chat).toBeFocused();
      await expect(all).toBeVisible();
      await expect(setup).toBeHidden();
      await expect(lab.getByText("Permission mode:")).toBeHidden();
      await expect(lab.getByRole("button", { name: /^Copy Prompt 1/ })).toHaveCount(1);

      // Every file, in one paste, and nothing that isn't listed.
      await key(all, "Enter");
      const pasted = await clipboard(page);
      for (const f of files) expect(pasted).toContain(inLab(folder, f).trim());
      expect(pasted.match(/^=== .+ ===$/gm)).toHaveLength(files.length);
      expect(await page.content()).not.toContain("This folder is a practice sandbox");

      // One file: read it, copy it, download it.
      const file = files[1];
      const base = file.split("/").at(-1)!;
      const read = lab.getByRole("button", { name: `Read ${base}` });
      await key(read, "Enter");
      await expect(read).toHaveAttribute("aria-expanded", "true");
      await expect(lab.locator(".lab-files pre:visible")).toHaveText(inLab(folder, file).trim());
      await key(lab.getByRole("button", { name: `Copy ${base}` }), "Enter");
      await expect.poll(() => clipboard(page)).toBe(inLab(folder, file));
      const download = page.waitForEvent("download");
      await key(lab.getByRole("button", { name: `Download ${base}` }), "Enter");
      const got = await download;
      expect(got.suggestedFilename()).toBe(base);
      expect(readFileSync(await got.path(), "utf8")).toBe(inLab(folder, file));

      await clean(page);
      await shot(page, lab, `${folder}-chat-${width}`);

      // The choice stays, and the page is right before it hydrates: here its scripts never load.
      await page.route(/\.js(\?|$)/, (r) => r.abort());
      await page.reload({ waitUntil: "commit" });
      await expect(all).toBeVisible(NAV);
      await expect(setup).toBeHidden();
      const fill = (label: string) => lab.locator(".lab-where span", { hasText: label }).evaluate((e) => getComputedStyle(e).backgroundColor);
      expect(await fill("In a terminal or an app")).toBe("rgba(0, 0, 0, 0)");
      expect(await fill("In a chatbot")).not.toBe("rgba(0, 0, 0, 0)");
      await page.unroute(/\.js(\?|$)/);
      await page.reload();
      await expect(chat).toBeChecked();
      // Try until the page has hydrated. Not "networkidle": after a reload, link prefetches can hang for 30 s.
      await expect(async () => {
        await chat.check();
        await key(chat, "ArrowLeft");
        await expect(setup).toBeVisible({ timeout: 1_000 });
      }).toPass(NAV);
      await clean(page);
      await shot(page, lab, `${folder}-terminal-${width}`);
    });

test("files that a lab doesn't list can't be fetched", async ({ request }) => {
  for (const p of ["/labs/u1-1-agent-loop/CLAUDE.md", "/labs/u1-1-agent-loop/notes/2026-10-27-planning.md", "/labs/..%2f..%2fpackage.json", "/labs/%2e%2e/package.json"])
    expect([400, 404], p).toContain((await request.get(p)).status());
});

for (const width of [1280, 390])
  test(`“I can't run a terminal” shows chat versions and hides the other labs (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/settings");
    await page.waitForLoadState("networkidle");
    const toggle = page.getByRole("switch", { name: "I can’t run a terminal" });
    await key(toggle, "Space");
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await clean(page);

    // A chat version is shown, with its time, a way to skip it, and no choice to make.
    const { path, name } = LABS[0];
    await page.goto(path);
    const lab = page.getByRole("region", { name, exact: true });
    await expect(lab.getByRole("button", { name: "Copy all 3 files" })).toBeVisible(NAV);
    await expect(lab.getByText("If you can't use a chatbot either, skip the lab.")).toBeVisible();
    await expect(lab.getByRole("radio", { name: "In a terminal or an app" })).toBeHidden();
    await expect(lab.getByRole("region", { name: "Setup · shell" })).toBeHidden();
    await expect(page.locator(".lsn-meta").filter({ visible: true })).toContainText("min lab", { useInnerText: true });
    await page.waitForLoadState("networkidle");
    await clean(page);
    await shot(page, lab, `cant-run-${width}`);

    // A lab without one is hidden, and its time with it.
    await page.goto(TERMINAL_ONLY);
    await expect(page.getByRole("button", { name: "Show the lab" })).toBeVisible(NAV);
    await expect(page.locator(".lsn-meta").filter({ visible: true })).not.toContainText("min lab", { useInnerText: true });

    await page.goto("/labs");
    await expect(page.getByText("Labs with a chatbot version show you that one")).toBeVisible(NAV);
    const row = (t: string) => page.getByRole("link", { name: new RegExp(t) });
    await expect(row("Watch an agent work")).toContainText("Agent or chat");
    await expect(row("Watch an agent work").getByText("Hidden in the lesson")).toHaveCount(0);
    await expect(row("Answer an agent that stops").getByText("Hidden in the lesson")).toBeVisible();
    await page.waitForLoadState("networkidle");
    await clean(page);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/labs-${width}.png` });
  });
