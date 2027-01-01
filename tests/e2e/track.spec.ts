import { createClient } from "@libsql/client";
import { expect, test, type Locator, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { CORE, coreFor, WRITTEN } from "./course";

// Choosing a role track (lib/path.ts): the question in U0.2, on home and in Settings, what counts
// before and after the choice, and where Next goes at the ends of the shared lessons and a track.

const SHOTS = process.env.SHOT_DIR;
const NAV = { timeout: 60_000 };
const U01 = "/m/u0-start-here/00-what-ai-is";
const ENGINEERING = coreFor("engineering");
const isTrack = (block: string) => block === "engineering" || block === "product";
const SHARED = CORE.filter((l) => l.block !== "capstone");
const last = (block: string) => WRITTEN.filter((l) => l.block === block && !l.deeper).at(-1)!;
const first = (block: string) => WRITTEN.find((l) => l.block === block)!;

async function sql(statements: { sql: string; args?: (string | number)[] }[]) {
  const db = createClient({ url: "file:data/test.db", timeout: 5000 });
  try {
    for (const s of statements) await db.execute(s);
  } finally {
    db.close();
  }
}
const clear = () => sql([{ sql: "DELETE FROM settings WHERE key = 'track'" }, { sql: "DELETE FROM lesson_progress" }, { sql: "DELETE FROM activity" }]).catch(() => {});
const choose = (track: string) => sql([{ sql: "INSERT OR REPLACE INTO settings (key, value) VALUES ('track', ?)", args: [JSON.stringify(track)] }]);
const finish = (keys: string[]) =>
  sql(
    keys.map((key, i) => {
      const at = Date.now() - (keys.length - i) * 60_000;
      return { sql: "INSERT OR REPLACE INTO lesson_progress (lesson_key, status, step, started_at, completed_at) VALUES (?, 'completed', 3, ?, ?)", args: [key, at, at] };
    }),
  );

test.describe.configure({ mode: "serial" });
test.beforeEach(async ({ page }) => {
  test.slow(); // first compiles under `next dev`
  await page.addInitScript(() => sessionStorage.setItem("sb-boot", "1"));
  await page.goto("/settings");
  await clear();
});
test.afterAll(clear);

const question = (page: Page) => page.getByRole("radiogroup", { name: "Which is closer to your work?" });
const option = (page: Page, name: string) => question(page).getByRole("radio", { name });
const readout = (page: Page) => page.locator("section.gm-read");
const nextButton = (page: Page, name: string) => page.locator(".lsn-bar").getByRole("link", { name });

/** Picks with the keyboard and waits for it to be saved. */
async function press(page: Page, key: string) {
  const saved = page.waitForResponse((r) => r.request().headers()["next-action"] !== undefined, NAV);
  await page.keyboard.press(key);
  await saved;
}

async function check(page: Page, name: string, show?: Locator) {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await show?.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000); // fades, and the title after a refresh
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${name} scrolls sideways at ${width}`).toBeLessThanOrEqual(0);
    await expect(page).toHaveTitle(/\S/);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${width}.png` });
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}

test("U0.2 asks by keyboard, saves the answer, and Settings can change it", async ({ page }) => {
  await page.goto(U01);
  await expect(question(page)).toBeVisible(NAV);
  await expect(question(page).getByRole("radio", { checked: true })).toHaveCount(0);
  await expect(page.locator(".lsn-plate")).toContainText(`${CORE.length} lessons, about`);
  await expect(page.locator(".lsn-plate")).toContainText("plus the track you choose");
  await page.waitForLoadState("networkidle");
  await check(page, "track-u01", question(page));

  await option(page, "Engineering").focus();
  await press(page, "Space");
  await expect(option(page, "Engineering")).toBeChecked();
  await expect(option(page, "Engineering")).toBeFocused();
  await expect(page.getByRole("status").filter({ hasText: "The Engineering track is on your core path" })).toBeVisible();
  await expect(page.locator(".lsn-plate")).toContainText(`${ENGINEERING.length} lessons, about`, NAV);
  await expect(page.locator(".lsn-plate")).not.toContainText("plus the track you choose");
  await check(page, "track-u01-chosen", question(page));

  await page.goto("/settings");
  await expect(option(page, "Engineering")).toBeChecked(NAV);
  await page.waitForLoadState("networkidle");
  await option(page, "Engineering").focus();
  await press(page, "ArrowRight");
  await expect(option(page, "Product")).toBeChecked();
  await expect(option(page, "Product")).toBeFocused();
  await check(page, "track-settings", question(page));
  await page.reload();
  await expect(option(page, "Product")).toBeChecked(NAV);
});

test("home asks until there's a choice, then counts that track", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".home-intro")).toContainText("plus the track you choose", NAV);
  await page.waitForLoadState("networkidle");
  await check(page, "track-home");
  await option(page, "Engineering").focus();
  await press(page, "Space");
  await expect(page.locator(".home-intro")).toContainText(`${ENGINEERING.length} lessons, about`, NAV);
  await expect(option(page, "Engineering")).toBeFocused();
  await page.reload();
  await expect(page.locator(".home-intro")).toContainText(`${ENGINEERING.length} lessons, about`, NAV);
  await expect(question(page)).toHaveCount(0);
});

test("with no choice, the shared lessons lead to choosing a track", async ({ page }) => {
  await finish(SHARED.map((l) => l.key));
  await page.goto(`/m/${last("lead").key}`);
  await expect(nextButton(page, "Next: choose a track")).toHaveAttribute("href", "/#track", NAV);
  await expect(page.getByRole("navigation", { name: "Previous and next" }).getByRole("link", { name: /Choose your track/ })).toBeVisible();
  await check(page, "track-lesson-end", page.getByRole("navigation", { name: "Previous and next" }));

  await page.goto("/map");
  await expect(page.getByRole("region", { name: "Next step" }).getByRole("link", { name: "Choose your track" })).toHaveAttribute("href", "/#track", NAV);
  await expect(page.locator("#engineering")).toContainText("Not chosen yet");
  await check(page, "track-map-choose");

  await page.goto("/");
  const go = readout(page).getByRole("link", { name: /choose your track/i });
  await expect(go).toBeVisible(NAV);
  await expect(page.getByRole("navigation", { name: "Main menu" }).getByRole("link", { name: /^Labs/ })).not.toContainText("CAP");
  await page.waitForLoadState("networkidle");
  await check(page, "track-home-choose", readout(page));
  await go.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#track")).toBeFocused();
  await page.keyboard.press("Tab");
  await press(page, "Space");
  await expect(option(page, "Engineering")).toBeChecked();
  await expect(readout(page).locator(`a[href="/m/${first("engineering").key}"]`).first()).toBeVisible(NAV);
});

test("an engineering learner goes from the last E lesson to the capstones, and product is optional", async ({ page }) => {
  await choose("engineering");
  const e = last("engineering");
  await page.goto(`/m/${e.key}`);
  await expect(nextButton(page, "Next lesson")).toHaveAttribute("href", `/m/${first("capstone").key}`, NAV);
  await expect(page.locator(".lsn-meta").filter({ visible: true })).not.toContainText("Optional");

  const p = first("product");
  await finish([...SHARED, ...WRITTEN.filter((l) => l.block === "engineering"), p].map((l) => l.key));
  await page.goto("/map");
  await expect(page.getByRole("region", { name: "Pick up here" }).getByRole("link")).toHaveAttribute("href", `/m/${first("capstone").key}`, NAV);
  await expect(page.locator(".m-count")).toContainText(`${ENGINEERING.length - 2} of ${ENGINEERING.length} core lessons done`);
  const product = page.locator("#product");
  await expect(product.locator(".m-block-head")).toContainText("Optional");
  await expect(product.locator(".m-block-head")).toContainText(`1 of ${WRITTEN.filter((l) => l.block === "product").length} done`);
  await expect(product.locator(".m-row").first()).toContainText("Completed");
  await check(page, "track-map-optional", product);

  // The product lessons stay open, say they're optional, and run on through their own track.
  await page.goto(`/m/${p.key}`);
  await expect(page.locator(".lsn-meta").filter({ visible: true })).toContainText("Optional", NAV);
  await expect(nextButton(page, "Next lesson")).toHaveAttribute("href", `/m/${WRITTEN.filter((l) => l.block === "product")[1].key}`);
  await page.goto(`/m/${p.module}`);
  await expect(page.locator(".mod-stats")).toContainText("Optional", NAV);
  await check(page, "track-module-optional");
  expect(WRITTEN.some((l) => isTrack(l.block) && l.deeper)).toBe(false);
});
