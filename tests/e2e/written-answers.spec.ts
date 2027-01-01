import { createClient } from "@libsql/client";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// What learners write is saved as they type, comes back, and is listed on /answers.
const SHOTS = process.env.SHOT_DIR;
const NAV = { timeout: 60_000 };
test.describe.configure({ timeout: 180_000 });

const NO = { id: "p1-4.write-no", path: "/m/p1-how-ai-is-changing-product/04-choose-what-to-build", lesson: "P1.4 Choose what's worth building" };
const TRUST = { id: "u3-1.write-trust", path: "/m/u3-scaling-yourself/01-the-trust-ladder" };

async function query(sql: string, args: (string | number)[] = []) {
  const db = createClient({ url: "file:data/test.db", timeout: 5000 });
  try {
    return (await db.execute({ sql, args })).rows;
  } finally {
    db.close();
  }
}
const clear = () => query("DELETE FROM written_answers").catch(() => {}); // no table before the first request
const saved = async (id: string) => (await query("SELECT answer FROM written_answers WHERE exercise_id = ?", [id]))[0]?.answer;
const seed = (id: string, lessonKey: string, prompt: string, answer: string) =>
  query("INSERT INTO written_answers VALUES (?, ?, ?, ?, ?)", [id, lessonKey, prompt, answer, Date.now()]);

test.beforeEach(async ({ page }) => {
  await clear();
  await page.addInitScript(() => sessionStorage.setItem("sb-boot", "1"));
});
test.afterAll(clear);

const block = (page: Page, id: string) => page.locator(`[id="${id}"]`);
const box = (page: Page, id: string) => block(page, id).getByRole("textbox", { name: "Your answer" });

async function openLesson(page: Page, { id, path }: { id: string; path: string }) {
  await page.goto(path);
  await expect(box(page, id)).toBeVisible(NAV);
  await page.waitForLoadState("networkidle").catch(() => {});
}

async function expectNoAxeViolations(page: Page) {
  await page.waitForTimeout(500);
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

test("saves while you type, without moving focus, and brings the text back", async ({ page }) => {
  await openLesson(page, NO);
  await expect(block(page, NO.id).getByText("What you write is saved on this computer.")).toBeVisible();
  await box(page, NO.id).click();
  await page.keyboard.type("Hi Jordan, no.");
  await expect(block(page, NO.id).getByText("Saved on this computer")).toBeVisible();
  await expect(box(page, NO.id)).toBeFocused();
  await page.keyboard.press("Home");
  await page.keyboard.type("> ");
  await expect.poll(() => saved(NO.id)).toBe("> Hi Jordan, no.");
  await page.keyboard.type("x"); // the caret is still where they left it
  await expect(box(page, NO.id)).toHaveValue("> xHi Jordan, no.");
  await expect.poll(() => saved(NO.id)).toBe("> xHi Jordan, no.");

  await page.reload();
  await expect(box(page, NO.id)).toHaveValue("> xHi Jordan, no.", NAV);
  await expect(block(page, NO.id).getByText("Saved on this computer")).toBeVisible();

  // Emptying the box removes the answer.
  await page.waitForLoadState("networkidle").catch(() => {});
  await box(page, NO.id).fill("");
  await expect.poll(() => saved(NO.id)).toBeUndefined();
});

test("keeps what you typed when you go straight to another page, and back", async ({ page }) => {
  await openLesson(page, NO);
  await box(page, NO.id).fill("Typed just before leaving.");
  await page.evaluate(() => document.querySelector<HTMLAnchorElement>('a[href="/settings"]')!.click()); // no blur, no pause
  await expect(page).toHaveURL(/\/settings$/, NAV);
  await expect.poll(() => saved(NO.id)).toBe("Typed just before leaving.");
  await page.goBack();
  await expect(box(page, NO.id)).toHaveValue("Typed just before leaving.", NAV);
});

test("asks before the browser closes the page on text that isn't saved", async ({ page }) => {
  await openLesson(page, NO);
  await box(page, NO.id).click();
  await page.keyboard.type("Nearly lost");
  const dialog = page.waitForEvent("dialog");
  page.evaluate(() => location.reload()).catch(() => {});
  const d = await dialog;
  expect(d.type()).toBe("beforeunload");
  await d.dismiss();
  await expect.poll(() => saved(NO.id)).toBe("Nearly lost");
  await expect(box(page, NO.id)).toHaveValue("Nearly lost");
});

test("says so when a save fails, keeps the text, and saves it once it can", async ({ page }) => {
  await openLesson(page, NO);
  await page.route("**/*", (r) => (r.request().method() === "POST" && r.request().headers()["next-action"] ? r.abort() : r.fallback()));
  await box(page, NO.id).fill("Still here");
  await expect(block(page, NO.id).getByRole("alert")).toContainText("Not saved yet.");
  await expect(block(page, NO.id).getByText("Saved on this computer")).toHaveCount(0);
  await expect(box(page, NO.id)).toHaveValue("Still here");
  await expectNoAxeViolations(page);
  if (SHOTS) await block(page, NO.id).screenshot({ path: `${SHOTS}/wtc-failed.png` });
  await page.unroute("**/*");
  await block(page, NO.id).getByRole("button", { name: "Try saving again" }).press("Enter");
  await expect(block(page, NO.id).getByText("Saved on this computer")).toBeVisible();
  await expect(box(page, NO.id)).toBeFocused();
  expect(await saved(NO.id)).toBe("Still here");
});

test("tells you when an answer is too long, and never cuts it", async ({ page }) => {
  await openLesson(page, NO);
  await box(page, NO.id).fill("a".repeat(19_000));
  await expect(block(page, NO.id)).toContainText("Saved on this computer · 19,000 of 20,000 characters");
  await box(page, NO.id).fill("b".repeat(20_001));
  await expect(block(page, NO.id).getByRole("alert")).toContainText("too long to save");
  await expect(block(page, NO.id)).toContainText("20,001 characters now");
  expect(String(await box(page, NO.id).inputValue()).length).toBe(20_001);
  await page.waitForTimeout(800);
  expect(await saved(NO.id)).toBe("a".repeat(19_000));
});

test("Your answers: empty, then from home, copy, open in the lesson and delete, by keyboard", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const copied = () => page.evaluate(() => navigator.clipboard.readText());
  await page.goto("/answers");
  await expect(page.getByRole("heading", { name: "Nothing here yet" })).toBeVisible(NAV);
  await expect(page.getByRole("button", { name: /Copy all/ })).toHaveCount(0);
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/answers-empty.png` });

  await seed(TRUST.id, "u3-scaling-yourself/01-the-trust-ladder", "Answer the four questions.", "I check it every day.");
  await seed(NO.id, "p1-how-ai-is-changing-product/04-choose-what-to-build", "Write to Jordan.", "Hi Jordan,\n\nno.");
  await seed("zz-9.write-gone", "gone/99-old", "An old question.", "An old answer.");
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main menu" }).getByRole("link", { name: /^Your answers 3 saved/ }).press("Enter");
  await expect(page).toHaveURL(/\/answers$/, NAV);
  const main = page.locator("#main");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText(["U3 Scaling yourself", "P1 How AI is changing product management", "No longer in the course"], NAV);
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/answers.png`, fullPage: true });

  await main.getByRole("button", { name: `Copy your answer for ${NO.lesson}` }).press("Enter");
  await expect.poll(copied).toBe("Hi Jordan,\n\nno.");
  await main.getByRole("button", { name: "Copy all as Markdown" }).press("Enter");
  await expect.poll(copied).toContain(`### ${NO.lesson}\n\n> Write to Jordan.\n\nHi Jordan,\n\nno.`);

  // Deleting asks first. Esc and Keep it change nothing, and don't leave the page.
  const del = main.getByRole("button", { name: `Delete your answer for ${NO.lesson}` });
  await del.press("Enter");
  await expect(main.getByRole("button", { name: "Keep it" })).toBeFocused();
  await expectNoAxeViolations(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/answers-delete.png`, fullPage: true });
  await page.keyboard.press("Escape");
  await expect(del).toBeFocused();
  await expect(page).toHaveURL(/\/answers$/);

  // The link goes to the exercise itself, with the answer in it.
  await main.getByRole("link", { name: `Open in lesson for ${NO.lesson}` }).press("Enter");
  await expect(box(page, NO.id)).toHaveValue("Hi Jordan,\n\nno.", NAV);
  await expect(box(page, NO.id)).toBeInViewport();

  // An edit made there is on the page you come back to.
  await box(page, NO.id).fill("Changed.");
  await page.goBack();
  await expect(main.locator(".ans-text", { hasText: "Changed." })).toBeVisible(NAV);

  await del.press("Enter");
  await main.getByRole("button", { name: "Delete it" }).press("Enter");
  await expect(main.getByRole("heading", { name: NO.lesson })).toHaveCount(0);
  await expect(main.getByRole("heading", { name: "A lesson that was removed" })).toBeFocused();
  expect(await saved(NO.id)).toBeUndefined();

  // And the lesson the browser kept for Forward is empty too.
  await page.goForward();
  await expect(box(page, NO.id)).toHaveValue("", NAV);
  await page.goBack();

  for (let left = 2; left > 0; left--) {
    await main.getByRole("button", { name: /^Delete your answer/ }).first().press("Enter");
    await main.getByRole("button", { name: "Delete it" }).press("Enter");
    await expect(main.getByRole("button", { name: "Delete it" })).toHaveCount(0);
  }
  await expect(page.getByRole("heading", { name: "Nothing here yet" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Your answers" })).toBeFocused();
});

test("Your answers fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/settings");
  await page.locator("#main").getByRole("link", { name: "Your answers" }).click(NAV);
  await expect(page).toHaveURL(/\/answers$/, NAV);
  await seed(NO.id, "p1-how-ai-is-changing-product/04-choose-what-to-build", "Write to Jordan.", `Hi Jordan,\n\n${"w".repeat(200)}`);
  await page.reload();
  await expect(page.getByRole("heading", { name: NO.lesson })).toBeVisible(NAV);
  await expectNoAxeViolations(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/answers-390.png`, fullPage: true });
});
