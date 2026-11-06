import { createClient } from "@libsql/client";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// The course map (DESIGN.md §5.6): the holo-ring's three rings are one tab stop each with
// roving focus (arrows move and select, Enter goes in, Esc goes out), every ring has a list
// twin, the mission index links every lesson, and it passes axe in both themes at 1280 and
// 390 without sideways scroll. It seeds a little progress so the ring shows its states and
// removes it afterwards.

const SHOTS = process.env.SHOT_DIR;
const NAV = { timeout: 60_000 };
const SEEDED = ["u1-agent-craft/01-the-agent-loop-felt", "u1-agent-craft/02-goal-a-way-to-check-it"];

async function sql(statements: { sql: string; args?: (string | number)[] }[]) {
  const db = createClient({ url: "file:data/test.db" });
  try {
    for (const s of statements) await db.execute(s);
  } finally {
    db.close();
  }
}

// First compiles under `next dev` are slow.
test.beforeEach(() => test.slow());

test.afterAll(() =>
  sql([{ sql: `DELETE FROM lesson_progress WHERE lesson_key IN (?, ?)`, args: SEEDED }]).catch(() => {}),
);

async function open(page: Page, theme: "dark" | "light" = "dark") {
  await page.addInitScript((t) => {
    localStorage.setItem("theme", t);
    sessionStorage.setItem("sb-boot", "1");
  }, theme);
  await page.goto("/map");
  await expect(ring(page, "Blocks").getByRole("radio", { checked: true })).toBeVisible(NAV);
}

const ring = (page: Page, name: string | RegExp) => page.getByRole("radiogroup", { name });

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

test("each ring is one tab stop: arrows move and select, Enter goes in, Esc goes out", async ({ page }) => {
  await open(page);
  const blocks = ring(page, "Blocks");
  await blocks.getByRole("radio", { checked: true }).focus();
  await page.keyboard.press("Home");
  await expect(blocks.getByRole("radio", { name: /^Use,/ })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  const judge = blocks.getByRole("radio", { name: /^Judge,/ });
  await expect(judge).toBeFocused();
  await expect(judge).toHaveAttribute("aria-checked", "true");
  await expect(blocks.getByRole("radio", { checked: true })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 2, name: "Judge" })).toBeVisible();

  // One tab stop per ring: Tab leaves the blocks ring for the selected module.
  await page.keyboard.press("Tab");
  const modules = ring(page, "Modules in Judge");
  await expect(modules.getByRole("radio", { name: /^J1 / })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(judge).toBeFocused();

  // Enter goes inward: blocks → modules → lessons → the lesson's action.
  await page.keyboard.press("Enter");
  await expect(modules.getByRole("radio", { name: /^J1 / })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(modules.getByRole("radio", { name: /^J2 / })).toBeFocused();
  await expect(modules.getByRole("radio", { name: /^J2 / })).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("Enter");
  const lessons = ring(page, "Lessons in J2");
  await expect(lessons.getByRole("radio", { name: /^J2\.1 / })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(lessons.getByRole("radio", { name: /^J2\.2 / })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft"); // wraps to the last lesson
  await expect(lessons.getByRole("radio", { checked: true })).toBeFocused();
  await expect(lessons.getByRole("radio", { name: /^J2\.1 / })).toHaveAttribute("aria-checked", "false");
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  const action = page.getByRole("link", { name: /^Start lesson J2\.2 / });
  await expect(action).toBeFocused();
  await expect(action).toHaveAttribute("href", /^\/m\/j2-[^/]+\/[^/]+$/);

  // Esc goes outward, and never leaves the page until past the blocks ring.
  await page.keyboard.press("Escape");
  await expect(lessons.getByRole("radio", { name: /^J2\.2 / })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(modules.getByRole("radio", { name: /^J2 / })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(judge).toBeFocused();
  await expect(page).toHaveURL(/\/map$/);
  await page.keyboard.press("Escape"); // the top bar's Back
  await expect(page).toHaveURL(/\/$/, NAV);
});

test("every ring has a list twin, and the lists link to modules and lessons", async ({ page }) => {
  await open(page);
  const left = page.locator(".m-left");
  await left.getByRole("button", { name: /^Lead/ }).click();
  await expect(ring(page, "Blocks").getByRole("radio", { name: /^Lead,/ })).toHaveAttribute("aria-checked", "true");
  await expect(left.getByRole("button", { name: /^Lead/ })).toBeFocused();

  await left.getByRole("button", { name: /^Engineering track/ }).click();
  const e2 = left.getByRole("button", { name: /^E2 / });
  await e2.click();
  await expect(e2).toHaveAttribute("aria-pressed", "true");
  await expect(ring(page, "Modules in Engineering track").getByRole("radio", { name: /^E2 / })).toHaveAttribute("aria-checked", "true");

  const detail = page.locator(".m-right");
  const third = detail.getByRole("button", { name: /^E2\.3 / });
  await third.click();
  await expect(third).toHaveAttribute("aria-pressed", "true");
  await expect(ring(page, "Lessons in E2").getByRole("radio", { name: /^E2\.3 / })).toHaveAttribute("aria-checked", "true");

  // Esc from a list goes to its ring.
  await page.keyboard.press("Escape");
  await expect(ring(page, "Lessons in E2").getByRole("radio", { name: /^E2\.3 / })).toBeFocused();

  await detail.getByRole("link", { name: /^Module overview/ }).click();
  await expect(page).toHaveURL(/\/m\/e2-[^/]+$/, NAV);

  // The mission index lists every lesson as a plain link.
  await page.goto("/map");
  const index = page.getByRole("region", { name: "Mission index" });
  await expect(index.getByRole("article")).toHaveCount(17, NAV);
  await index.getByRole("link", { name: /The agent loop, felt/ }).click();
  await expect(page).toHaveURL(/\/m\/u1-agent-craft\/01-the-agent-loop-felt$/, NAV);
});

for (const theme of ["dark", "light"] as const) {
  for (const width of [1280, 390]) {
    test(`passes axe and fits at ${width}px (${theme})`, async ({ page }) => {
      await sql([
        {
          sql: "INSERT OR REPLACE INTO lesson_progress (lesson_key, status, started_at, completed_at) VALUES (?, 'completed', ?, ?), (?, 'started', ?, NULL)",
          args: [SEEDED[0], Date.now() - 60_000, Date.now(), SEEDED[1], Date.now()],
        },
      ]).catch(() => {}); // the table appears on the first request; the checks below don't need the seed
      await page.setViewportSize({ width, height: 900 });
      await open(page, theme);
      await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${theme}\\b`));
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow, "page scrolls sideways").toBeLessThanOrEqual(0);
      await expectNoAxeViolations(page);
      // Labs only filters without breaking anything.
      await page.getByRole("button", { name: "Labs only" }).click();
      await expect(page.getByRole("button", { name: "Labs only" })).toHaveAttribute("aria-pressed", "true");
      await page.getByRole("button", { name: "Labs only" }).click();
      // The focus ring on the ring shows.
      await ring(page, "Blocks").getByRole("radio", { checked: true }).focus();
      await page.keyboard.press("ArrowRight");
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/map-${theme}-${width}.png`, fullPage: true });
    });
  }
}
