import { expect, test, type Locator, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const SHOTS = process.env.SHOT_DIR;
const LESSON = "/m/u1-agent-craft/01-the-agent-loop-felt";

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

const trigger = (page: Page, id: string) => page.locator(`button[data-term="${id}"]`);
const popover = (page: Page, name: string) => page.getByRole("dialog", { name });

/**
 * The SSR button already says aria-expanded="false", but until React hydrates it
 * there is no click handler, so a key press on a cold `next dev` page is lost.
 * Wait until React has attached its props (with onClick) to the element.
 */
async function waitForHydration(locator: Locator) {
  await expect
    .poll(() =>
      locator.evaluate((el) =>
        Object.keys(el).some((k) => k.startsWith("__reactProps$") && typeof (el as unknown as Record<string, { onClick?: unknown }>)[k]?.onClick === "function"),
      ),
    )
    .toBe(true);
}

test.describe("glossary term popover", () => {
  test("opens by keyboard, moves focus in, and Esc returns focus", async ({ page }) => {
    test.slow(); // Includes a full axe run.
    await page.goto(LESSON);
    const term = trigger(page, "agent");
    await expect(term).toHaveAttribute("aria-expanded", "false");
    await waitForHydration(term);

    // Leave room under the term, or the popover opens above it.
    await term.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await term.focus();
    await page.keyboard.press("Enter");
    const dialog = popover(page, "Agent");
    await expect(dialog).toBeVisible();
    await expect(term).toHaveAttribute("aria-expanded", "true");
    await expect(dialog).toBeFocused();
    await expect(dialog.getByRole("link", { name: /Open in glossary/ })).toHaveAttribute("href", "/glossary#agent");

    // Inside the viewport and below the term, not covering it.
    const box = (await dialog.boundingBox())!;
    const tbox = (await term.boundingBox())!;
    const vw = page.viewportSize()!.width;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(vw);
    expect(box.y).toBeGreaterThanOrEqual(tbox.y + tbox.height);

    await expectNoAxeViolations(page);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/term-popover.png` });

    // Tab reaches the popover's links, then Esc closes and returns focus.
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("link").first()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(term).toBeFocused();
    await expect(term).toHaveAttribute("aria-expanded", "false");
  });

  test("opens on hover, stays open while hovered, Esc dismisses without moving focus", async ({ page }) => {
    await page.goto(LESSON);
    const term = trigger(page, "agent");
    const dialog = popover(page, "Agent");

    await term.hover();
    await expect(dialog).toBeVisible();
    await expect(term).not.toBeFocused();

    // Hoverable: moving the pointer onto the popover keeps it open.
    await dialog.hover();
    await page.waitForTimeout(400);
    await expect(dialog).toBeVisible();

    // Dismissible: Esc closes it while the pointer is still over it.
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    // Moving the pointer away from a hover-opened popover closes it.
    await page.mouse.move(0, 0);
    await term.hover();
    await expect(dialog).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(dialog).toBeHidden();
  });

  test("click pins it open; a click outside closes it", async ({ page }) => {
    await page.goto(LESSON);
    const term = trigger(page, "agent");
    const dialog = popover(page, "Agent");
    await term.click();
    await expect(dialog).toBeVisible();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(300);
    await expect(dialog).toBeVisible();
    await page.getByRole("heading", { name: "What we're going to do" }).click();
    await expect(dialog).toBeHidden();
  });

  test("fits a 320px viewport", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(LESSON);
    await trigger(page, "agent").click();
    const box = (await popover(page, "Agent").boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
  });

  test("links to the full entry, which is highlighted and focused", async ({ page }) => {
    test.slow(); // The click is the first visit to /glossary, which compiles it under `next dev`.
    await page.goto(LESSON);
    await trigger(page, "agent").click();
    await popover(page, "Agent").getByRole("link", { name: /Open in glossary/ }).click();
    // A client-side navigation that waits on that compile: well over the default 5s on a cold cache.
    await expect(page).toHaveURL(/\/glossary#agent$/, { timeout: 60_000 });
    const entry = page.locator("article#agent");
    await expect(entry).toHaveAttribute("data-target", "true", { timeout: 60_000 });
    await expect(entry).toBeFocused();
    await expect(entry).toBeInViewport();
    await expect(entry.getByText("Linked term")).toBeVisible();
  });
});

test.describe("glossary page", () => {
  test("search filters across term, aliases and short definition", async ({ page }) => {
    await page.goto("/glossary");
    const search = page.getByLabel("Search terms");
    const total = await page.locator("article").count();
    expect(total).toBeGreaterThanOrEqual(50);

    await search.fill("injection");
    await expect(page.locator("article#prompt-injection")).toBeVisible();
    await expect(page.locator("article#agent")).toHaveCount(0);
    await expect(page.getByText(new RegExp(`of ${total} terms match`))).toBeVisible();

    // Alias match: "fabrication" is an alias of hallucination.
    await search.fill("fabrication");
    await expect(page.locator("article#hallucination")).toBeVisible();

    await search.fill("zzzz-nothing");
    await expect(page.getByText(/No terms match/)).toBeVisible();
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(page.locator("article")).toHaveCount(total);
  });

  test("groups by category and follows related-term links", async ({ page }) => {
    await page.goto("/glossary");
    await page.getByRole("button", { name: "By category" }).click();
    await expect(page.getByRole("button", { name: "By category" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("heading", { level: 2, name: "Risk and governance" })).toBeVisible();

    const entry = page.locator("article#prompt-injection");
    await entry.getByRole("link", { name: "Lethal trifecta" }).click();
    await expect(page).toHaveURL(/#lethal-trifecta$/);
    await expect(page.locator("article#lethal-trifecta")).toHaveAttribute("data-target", "true");
    await expect(page.locator("article#lethal-trifecta")).toBeFocused();
  });
});
