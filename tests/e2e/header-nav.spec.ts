import { expect, test } from "@playwright/test";

// Regression: the main nav scrolls horizontally (overflow-x: auto), which makes
// overflow-y compute to auto as well. Anything poking out of its box vertically
// (the active underline, a focus ring) used to give the header nav a vertical
// scrollbar and clip the focus ring.
const WIDTHS = [360, 768, 1280];
const PATHS = ["/", "/map"];

for (const theme of ["dark", "light"] as const) {
  for (const width of WIDTHS) {
    test(`main nav has no vertical overflow at ${width}px (${theme})`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.setViewportSize({ width, height: 800 });

      for (const path of PATHS) {
        await page.goto(path);
        const nav = page.getByRole("navigation", { name: "Main" });
        await expect(nav).toBeVisible();
        await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${theme}\\b`));

        const box = await nav.evaluate((n) => ({ sh: n.scrollHeight, ch: n.clientHeight }));
        expect(box.sh, `${path}: scrollHeight vs clientHeight`).toBeLessThanOrEqual(box.ch);

        // The active underline is still drawn, inside the nav.
        await expect(nav.locator('[aria-current="page"] > span.absolute')).toBeVisible();

        // Each link's focus ring (on its visible pill) fits vertically inside the nav.
        for (const link of await nav.getByRole("link").all()) {
          await link.focus();
          const ring = await link.evaluate((a) => {
            const n = a.closest("nav")!.getBoundingClientRect();
            const pill = a.firstElementChild!;
            const r = pill.getBoundingClientRect();
            const cs = getComputedStyle(pill);
            const out = parseFloat(cs.outlineWidth) + parseFloat(cs.outlineOffset);
            return { style: cs.outlineStyle, top: r.top - out - n.top, bottom: n.bottom - (r.bottom + out) };
          });
          expect(ring.style, `${path}: focus ring visible`).not.toBe("none");
          expect(ring.top, `${path}: ring clipped at top`).toBeGreaterThanOrEqual(0);
          expect(ring.bottom, `${path}: ring clipped at bottom`).toBeGreaterThanOrEqual(0);
        }
      }
    });
  }
}
