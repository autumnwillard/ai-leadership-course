import { expect, test, type Page } from "@playwright/test";

// The HUD top bar (DESIGN.md §5.1): it fits at every width without scrolling or clipping
// focus rings, breadcrumbs and Back (with Esc) go one level up, and the Sound and Motion
// toggles work and persist. The app is dark only: there is no theme toggle.
const WIDTHS = [360, 768, 1280];
const PATHS = ["/", "/map", "/m/u1-agent-craft/01-the-agent-loop-felt"];
const NAV = { timeout: 60_000 };

async function setup(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem("sb-boot", "1"));
}

for (const width of WIDTHS) {
  test(`top bar fits and its focus rings show at ${width}px`, async ({ page }) => {
    test.slow();
    await setup(page);
    await page.setViewportSize({ width, height: 800 });

    for (const path of PATHS) {
      await page.goto(path);
      const bar = page.getByRole("banner");
      await expect(bar.getByRole("link", { name: "Starboard home" })).toBeVisible(NAV);
      await expect(bar.getByRole("button", { name: "Daylight" })).toHaveCount(0);

      // No horizontal scroll from the bar, and nothing in it overflows the viewport.
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow, `${path}: page scrolls sideways`).toBeLessThanOrEqual(0);

      for (const control of await bar.locator("a, button").all()) {
        if (!(await control.isVisible())) continue;
        await control.focus();
        const ring = await control.evaluate((el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          const out = parseFloat(cs.outlineWidth) + parseFloat(cs.outlineOffset);
          return { style: cs.outlineStyle, left: r.left - out, right: innerWidth - (r.right + out), top: r.top - out };
        });
        expect(ring.style, `${path}: focus ring visible`).not.toBe("none");
        expect(ring.left, `${path}: ring clipped at left`).toBeGreaterThanOrEqual(0);
        expect(ring.right, `${path}: ring clipped at right`).toBeGreaterThanOrEqual(0);
        expect(ring.top, `${path}: ring clipped at top`).toBeGreaterThanOrEqual(0);
      }
    }
  });
}

for (const width of [1280, 1000]) {
  test(`top bar is a single row at ${width}px`, async ({ page }) => {
    test.slow();
    await setup(page);
    await page.setViewportSize({ width, height: 800 });
    for (const path of PATHS) {
      await page.goto(path);
      const bar = page.getByRole("banner");
      const brand = bar.getByRole("link", { name: "Starboard home" });
      await expect(brand).toBeVisible(NAV);
      await expect(bar.getByRole("button", { name: "Motion" })).toBeVisible();
      if (path !== "/") await expect(bar.getByRole("link", { name: /^Back to/ })).toBeVisible();
      // Every visible control sits on the brand's row, and the bar is one control tall.
      const rows = await bar.evaluate((el) => {
        const b = el.querySelector(".brand")!.getBoundingClientRect();
        const mid = b.top + b.height / 2;
        const off = [...el.querySelectorAll("a, button")]
          .map((c) => c.getBoundingClientRect())
          .filter((r) => r.width > 0 && r.height > 0)
          .filter((r) => r.top > mid || r.bottom < mid).length;
        return { off, height: el.getBoundingClientRect().height };
      });
      expect(rows.off, `${path}: controls off the brand's row`).toBe(0);
      expect(rows.height, `${path}: bar height`).toBeLessThan(70);
    }
  });
}

test("Settings' Display switches and the top bar toggles stay in sync", async ({ page }) => {
  await setup(page);
  await page.goto("/settings");
  const bar = page.getByRole("banner");
  const main = page.locator("#main");
  const sound = main.getByRole("switch", { name: "Sound" });
  const motion = main.getByRole("switch", { name: "Motion" });

  await expect(sound).toHaveAttribute("aria-checked", "false", NAV);
  await expect(main.getByRole("switch", { name: "Daylight" })).toHaveCount(0);
  await expect(motion).toHaveAttribute("aria-checked", "true");
  await expect(sound).toHaveAccessibleDescription(/Off by default/);

  // The first click can land before hydration under `next dev`; retry until it takes.
  await expect(async () => {
    if ((await sound.getAttribute("aria-checked")) !== "true") await sound.click();
    await expect(sound).toHaveAttribute("aria-checked", "true", { timeout: 2_000 });
  }).toPass(NAV);
  await expect(bar.getByRole("button", { name: "Sound" })).toHaveAttribute("aria-pressed", "true");

  await bar.getByRole("button", { name: "Motion" }).click();
  await expect(motion).toHaveAttribute("aria-checked", "false");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");

  await motion.press("Space");
  await expect(motion).toHaveAttribute("aria-checked", "true");
  await expect(bar.getByRole("button", { name: "Motion" })).toHaveAttribute("aria-pressed", "true");
});

test("breadcrumbs name the route, and Back and Esc go one level up", async ({ page }) => {
  test.slow(); // several first compiles under `next dev`
  await setup(page);
  await page.goto("/m/u1-agent-craft/01-the-agent-loop-felt");
  const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(crumbs.getByRole("listitem")).toHaveText(["Starboard", "Missions", "U1 Agent craft", "U1.1 The agent loop, felt"], NAV);
  await expect(crumbs.locator('[aria-current="page"]')).toHaveText("U1.1 The agent loop, felt");

  await page.getByRole("link", { name: "Back to U1 Agent craft" }).click();
  await expect(page).toHaveURL(/\/m\/u1-agent-craft$/, NAV);

  // Esc is Back, except while something else owns it (typing in a field).
  await page.locator("body").press("Escape");
  await expect(page).toHaveURL(/\/map$/, NAV);
  await page.locator("body").press("Escape");
  await expect(page).toHaveURL(/\/$/, NAV);
  await expect(page.getByRole("link", { name: /^Back to/ })).toHaveCount(0);

  await page.goto("/glossary");
  const search = page.getByRole("searchbox").or(page.getByRole("textbox")).first();
  await search.focus();
  await search.press("Escape");
  await expect(page).toHaveURL(/\/glossary$/);
});

test("Sound and Motion toggle and persist", async ({ page }) => {
  await setup(page);
  await page.goto("/map");
  const bar = page.getByRole("banner");
  const sound = bar.getByRole("button", { name: "Sound" });
  const motion = bar.getByRole("button", { name: "Motion" });

  await expect(sound).toHaveAttribute("aria-pressed", "false", NAV); // off by default
  await expect(motion).toHaveAttribute("aria-pressed", "true");

  // The first click can land before hydration under `next dev`; retry until it takes.
  await expect(async () => {
    if ((await sound.getAttribute("aria-pressed")) !== "true") await sound.click();
    await expect(sound).toHaveAttribute("aria-pressed", "true", { timeout: 2_000 });
  }).toPass(NAV);
  await motion.click();
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await expect(motion).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off"); // applied before hydration
  await expect(bar.getByRole("button", { name: "Sound" })).toHaveAttribute("aria-pressed", "true");
  await expect(bar.getByRole("button", { name: "Motion" })).toHaveAttribute("aria-pressed", "false");
});

test("with a system reduced-motion preference, Motion shows off and can't be turned on", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/map");
  const motion = page.getByRole("banner").getByRole("button", { name: /^Motion/ });
  await expect(motion).toHaveAttribute("aria-pressed", "false", NAV);
  await expect(motion).toHaveAttribute("aria-disabled", "true");
  await expect(motion).toHaveAccessibleDescription("Off because your system asks for reduced motion");
  await context.close();
});
