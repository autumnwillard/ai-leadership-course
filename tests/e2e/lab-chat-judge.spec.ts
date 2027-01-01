import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// The chat versions of labs J4.3 and P5.4: what gets pasted, what stays out of it, and the prompts.
const SHOTS = process.env.SHOT_DIR;
const LABS = [
  {
    path: "/m/j4-cost-and-impact/03-the-misleading-dashboard",
    name: "Check a summary where every number is right",
    folder: "j4-3-left-out",
    files: ["chat/summary-for-the-owners.txt", "chat/usage-counts.txt"],
    later: ["usage-export.csv"],
    prompts: ["Prompt 1", "Prompt 2", "Prompt 3"],
    firstAsks: "what the summary leaves out",
    notPasted: ["420", "M-1001"], // Jude's reply comes later, and the export is only there to check
    notOnPage: ["near(more"],
  },
  {
    path: "/m/p5-shipping-ai-features/04-a-20-case-eval-with-an-agent-grader",
    name: "Check whether an AI can grade answers for you",
    folder: "p5-4-agent-grader",
    files: ["criteria.md", "chat/answers.txt"],
    later: [],
    prompts: ["Prompt 1", "Prompt 2"],
    firstAsks: "in order from c01 to c20",
    notPasted: ["Sam", "reference", "pass,", "fail,"],
    notOnPage: ["Sam: yes or no comes first"],
  },
];

const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

async function key(on: Locator, k: string) {
  await on.press(k);
  await on.page().evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

async function clean(page: Page) {
  // Next drops the page title for a moment while it refreshes, so scan again if that's when we looked.
  await expect(async () => {
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  }).toPass({ timeout: 20_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390])
  for (const { path, name, folder, files, later, prompts, firstAsks, notPasted, notOnPage } of LABS)
    test(`${folder}: do it in a chatbot (${width}px)`, async ({ page, context }) => {
      test.slow(); // first compiles under `next dev`
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const lab = page.getByRole("region", { name, exact: true });
      const terminal = lab.getByRole("radio", { name: "In a terminal or an app" });
      const chat = lab.getByRole("radio", { name: "In a chatbot" });
      await expect(terminal).toBeChecked({ timeout: 60_000 });
      await expect(lab.getByText("Using a desktop app, or a different agent?")).toBeVisible();

      await terminal.focus();
      await key(terminal, "ArrowRight");
      await expect(chat).toBeChecked();
      await expect(lab.getByRole("region", { name: "Setup · shell" })).toBeHidden();
      await expect(lab.getByText("Using a desktop app, or a different agent?")).toBeHidden();

      // One paste holds the listed files, and none of what the learner has to find or add.
      const all = lab.getByRole("button", { name: `Copy all ${files.length} files` });
      await key(all, "Enter");
      await expect.poll(() => clipboard(page)).toContain("=== ");
      const pasted = await clipboard(page);
      expect(pasted.match(/^=== .+ ===$/gm)).toEqual(files.map((f) => `=== ${f.split("/").at(-1)} ===`));
      for (const f of files) expect(pasted).toContain(readFileSync(`labs/${folder}/${f}`, "utf8").trim());
      for (const s of notPasted) expect(pasted).not.toContain(s);
      const html = await page.content();
      for (const s of notOnPage) expect(html).not.toContain(s);

      for (const f of [...files, ...later]) {
        const read = lab.getByRole("button", { name: `Read ${f.split("/").at(-1)}` });
        await key(read, "Enter");
        await expect(read).toHaveAttribute("aria-expanded", "true");
        await expect(lab.locator(".lab-files pre:visible")).toHaveText(readFileSync(`labs/${folder}/${f}`, "utf8").trim());
        if (f === files[1]) await clean(page);
        await key(read, "Enter");
        await expect(read).toHaveAttribute("aria-expanded", "false");
      }

      // Only the chat version's prompts can be reached, and they ask for its own steps.
      for (const p of prompts) await expect(lab.getByRole("button", { name: new RegExp(`^Copy ${p}`) })).toHaveCount(1);
      await expect(lab.getByRole("button", { name: /^Copy Your terminal/ })).toHaveCount(0);
      await key(lab.getByRole("button", { name: /^Copy Prompt 1/ }), "Enter");
      await expect.poll(() => clipboard(page)).toContain(firstAsks);

      await clean(page);
      if (SHOTS) {
        await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{display:none!important}" });
        await lab.screenshot({ path: `${SHOTS}/${folder}-chat-${width}.png` });
      }
    });
