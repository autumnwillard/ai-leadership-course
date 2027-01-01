import { createClient } from "@libsql/client";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { CORE, LESSONS, WRITTEN } from "./course";

// Home (DESIGN.md §5.2–5.3): the game menu, its readouts and the holo brain, the boot
// sequence, reduced motion, the weekly-rhythm rider, the empty and finished-module states,
// the highlight each menu item puts on the brain, the lesson card its nodes open, and axe.
//
// Specs share one test DB and run in file-name order. This one runs before any spec creates
// progress, so the learner starts brand new; it removes everything it seeds afterwards.

const SHOTS = process.env.SHOT_DIR;
const NAV = { timeout: 60_000 };
const U0 = ["u0-start-here/04-do-one-of-your-own-jobs", "u0-start-here/00-what-ai-is", "u0-start-here/01-what-changed-in-the-last-6-months", "u0-start-here/02-diagnostic", "u0-start-here/03-meet-larkspur"];
const U1 = ["u1-agent-craft/01-the-agent-loop-felt", "u1-agent-craft/02-goal-a-way-to-check-it"];

async function sql(statements: { sql: string; args?: (string | number)[] }[]) {
  const db = createClient({ url: "file:data/test.db", timeout: 5000 });
  try {
    for (const s of statements) await db.execute(s);
  } finally {
    db.close();
  }
}

/** This week's Monday to today, as YYYY-MM-DD local dates. */
function thisWeek() {
  const now = new Date();
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const out: string[] = [];
  for (let d = new Date(monday); d <= now; d.setDate(d.getDate() + 1)) out.push(d.toLocaleDateString("en-CA"));
  return out;
}

const cleanup = () =>
  sql([
    { sql: `DELETE FROM lesson_progress WHERE lesson_key IN (${[...U0, ...U1].map(() => "?").join(",")})`, args: [...U0, ...U1] },
    { sql: "DELETE FROM activity" },
  ]).catch(() => {}); // tables may not exist before the first request

test.afterAll(cleanup);
test.describe.configure({ mode: "serial", timeout: 120_000 });

async function open(page: Page, { boot = false }: { boot?: boolean } = {}) {
  await page.addInitScript((b) => {
    if (!b) sessionStorage.setItem("sb-boot", "1");
  }, boot);
  await page.goto("/");
  await expect(menu(page)).toBeVisible(NAV);
}

const menu = (page: Page) => page.getByRole("navigation", { name: "Main menu" });
const item = (page: Page, name: string) => menu(page).getByRole("link", { name: new RegExp(`^${name}`) });
const readout = (page: Page) => page.locator("section.gm-read");
const brain = (page: Page) => page.locator("#brain");

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

test("a brand-new learner gets a Start command, the first lesson and empty instruments", async ({ page }) => {
  await open(page);
  await expect(item(page, "Start")).toContainText("U0.1");
  await expect(readout(page).getByRole("heading", { name: "First mission" })).toBeVisible();
  await expect(readout(page).getByRole("link", { name: /Begin/ })).toHaveAttribute("href", `/m/${U0[0]}`);
  await expect(readout(page).getByRole("link", { name: "Take the diagnostic" })).toBeVisible();
  await expect(item(page, "Missions")).toContainText(`0/${CORE.length}`);
  await expect(item(page, "Review")).toContainText("Unlocks as you finish lessons");
  await expect(page.locator("#deck")).toContainText("No sessions yet this week");
  // The brain: a text alternative naming the current lesson, and a canvas once the renderer loads.
  await expect(page.getByRole("img", { name: new RegExp(`brain: ${LESSONS.length} lessons, ${WRITTEN.length < LESSONS.length ? `${WRITTEN.length} of them written so far, ` : ""}0 done\\. Current lesson U0\\.1 `) })).toBeVisible();
  await expect(brain(page).locator("canvas")).toHaveCount(1, NAV);
  await expect(brain(page)).toHaveAttribute("data-ready", "");
  await expect(brain(page).locator("canvas")).toHaveAttribute("aria-hidden", "true");
  await expect(brain(page).locator("canvas")).not.toHaveAttribute("tabindex");
  const box = await brain(page).locator("canvas").boundingBox();
  expect(box!.width).toBeGreaterThan(300);
  expect(box!.height).toBeGreaterThan(300);
});

test("the menu works by keyboard: arrows move, the bracket and readout follow, Enter goes", async ({ page }) => {
  await open(page);
  const net = brain(page);
  await item(page, "Start").focus();
  await expect(item(page, "Start")).toHaveClass(/\bon\b/);
  await expect(net).toHaveAttribute("data-hl", "continue");
  // Continue lights the current lesson's block (U0 is in Use); Missions lights the lessons not done.
  await expect(net).toHaveAttribute("data-highlight", "use");

  await page.keyboard.press("ArrowDown");
  await expect(item(page, "Missions")).toBeFocused();
  await expect(item(page, "Missions")).toHaveClass(/\bon\b/);
  await expect(readout(page).getByRole("heading", { name: "Missions" })).toBeVisible();
  await expect(net).toHaveAttribute("data-hl", "missions");
  await expect(net).toHaveAttribute("data-highlight", "missions");

  // The bracket slides to the selected item.
  const sel = page.locator(".gm-sel");
  await expect
    .poll(async () => {
      const [a, b] = await Promise.all([sel.boundingBox(), item(page, "Missions").boundingBox()]);
      return a && b ? Math.abs(a.y - b.y) : 99;
    })
    .toBeLessThan(2);

  await page.keyboard.press("ArrowDown");
  await expect(item(page, "Labs")).toBeFocused();
  await expect(net).toHaveAttribute("data-hl", "labs");
  await expect(net).toHaveAttribute("data-highlight", "labs");
  await page.keyboard.press("ArrowDown");
  await expect(net).toHaveAttribute("data-hl", "review");
  await expect(net).toHaveAttribute("data-highlight", "dim"); // nothing due yet: the whole brain dims gently
  await page.keyboard.press("End");
  await expect(item(page, "Progress")).toBeFocused();
  await page.keyboard.press("ArrowDown"); // wraps
  await expect(item(page, "Start")).toBeFocused();
  await page.keyboard.press("ArrowUp"); // wraps back
  await expect(item(page, "Progress")).toBeFocused();
  await page.keyboard.press("Home");
  await expect(item(page, "Start")).toBeFocused();

  // Hover selects too, and moves the highlight.
  await item(page, "Codex").hover();
  await expect(net).toHaveAttribute("data-hl", "codex");
  await expect(net).toHaveAttribute("data-highlight", "codex"); // lessons that use glossary terms
  await item(page, "Progress").hover();
  await expect(net).toHaveAttribute("data-highlight", "use"); // the focus module's block
  await item(page, "Codex").hover();
  await expect(readout(page).getByRole("heading", { name: "Codex" })).toBeVisible();

  // Enter charges, then navigates.
  await item(page, "Missions").focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/map$/, NAV);
});

test("Progress goes to the instrument deck and focuses it", async ({ page }) => {
  await open(page);
  await item(page, "Progress").click();
  await expect(page.locator("#deck")).toBeFocused();
  await expect(page).toHaveURL(/#deck$/);
});

/**
 * Opens home with the boot sequence due, and holds it on screen: the page's timers are frozen
 * and its CSS animations paused, so the test (not `next dev`'s speed) decides when it ends.
 */
async function openBooting(page: Page) {
  await page.clock.install();
  await page.addInitScript(() => {
    localStorage.setItem("theme", "dark");
    document.addEventListener("DOMContentLoaded", () => document.getAnimations().forEach((a) => a.pause()));
  });
  await page.goto("/");
  await expect(menu(page)).toBeAttached(NAV);
  await expect(page.locator("html")).toHaveClass(/boot-pending/);
  await expect(page.locator(".boot")).toBeVisible();
  // Wait for hydration: the boot component marks the session once it has taken over.
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("sb-boot")), NAV).toBe("1");
  await expect(page.locator(".boot")).toBeVisible(); // still up once hydrated
}

test("the boot sequence runs once per session and any key skips it", async ({ page }) => {
  await openBooting(page);
  const boot = page.locator(".boot");
  await page.keyboard.press("Space");
  await expect(boot).toBeHidden();
  await expect(page.locator("html")).not.toHaveClass(/boot-pending/);
  await page.reload();
  await expect(menu(page)).toBeVisible(NAV);
  await expect(boot).toBeHidden();
  await expect(page.locator("html")).not.toHaveClass(/boot-pending/);
});

test("the boot ends by itself, and its Skip button works", async ({ page }) => {
  await openBooting(page);
  await page.clock.runFor(1600);
  await expect(page.locator(".boot")).toBeHidden();

  await page.evaluate(() => sessionStorage.removeItem("sb-boot"));
  await page.reload();
  await expect(page.locator(".boot")).toBeVisible(NAV);
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("sb-boot")), NAV).toBe("1");
  // Keyboard users reach Skip with Tab (Tab alone doesn't end the boot).
  // It's the first thing in main, after the top bar.
  for (let i = 0; i < 20 && (await page.evaluate(() => document.activeElement?.textContent)) !== "Skip intro"; i++)
    await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.textContent)).toBe("Skip intro");
  await expect(page.locator(".boot")).toBeVisible();
  // Locator clicks wait on animation frames, which the frozen clock holds, so click by position.
  const box = await page.evaluate(() => {
    const r = document.querySelector(".boot-skip")!.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  await page.mouse.click(box.x, box.y);
  await expect(page.locator(".boot")).toBeHidden();
});

test("the weekly-rhythm dot rides the waveform, up and down its spikes", async ({ page }) => {
  // Activity on every day so far this week, so the trace has spikes to climb.
  await sql(thisWeek().map((date, i) => ({ sql: "INSERT OR REPLACE INTO activity (date, items) VALUES (?, ?)", args: [date, 3 + ((i * 5) % 9)] })));
  await open(page);
  const wave = page.getByRole("img", { name: /^This week so far/ });
  await expect(wave).toBeVisible();

  const samples = await page.evaluate(async () => {
    const rider = document.querySelector<SVGCircleElement>(".wave .rider")!;
    const trace = document.querySelector<SVGPathElement>(".wave .tr")!;
    const [anim] = rider.getAnimations();
    if (!anim) return null;
    anim.pause();
    const duration = Number(anim.effect!.getTiming().duration);
    const todayAt = Number(rider.dataset.todayAt);
    const total = trace.getTotalLength();
    const ctm = trace.getScreenCTM()!;
    const out: { y: number; dx: number; dy: number }[] = [];
    // The ride goes from the start to today over the first 85% of the loop.
    for (let i = 1; i <= 24; i++) {
      const f = i / 25;
      anim.currentTime = duration * 0.85 * f;
      await new Promise(requestAnimationFrame);
      const r = rider.getBoundingClientRect();
      const p = trace.getPointAtLength(total * todayAt * f).matrixTransform(ctm);
      const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
      out.push({ y: cy, dx: Math.abs(cx - p.x), dy: Math.abs(cy - p.y) });
    }
    return out;
  });

  expect(samples, "the rider has an animation").not.toBeNull();
  const ys = samples!.map((s) => s.y);
  // It goes up and down (spikes are tens of pixels tall), and stays on the trace throughout.
  expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(10);
  for (const s of samples!) {
    expect(s.dx).toBeLessThan(1.5);
    expect(s.dy).toBeLessThan(1.5);
  }
  if (SHOTS) await page.locator("#deck").screenshot({ path: `${SHOTS}/home-deck-dark.png` });
});

test("with reduced motion: no boot, no ambient loops, a still brain, and the rhythm dot rests at today", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    (window as unknown as { rafs: number }).rafs = 0;
    window.requestAnimationFrame = (cb) => ((window as unknown as { rafs: number }).rafs++, raf(cb));
  });
  await open(page, { boot: true }); // the session hasn't booted, but reduced motion skips it
  await expect(page.locator(".boot")).toBeHidden();
  await expect(page.locator("html")).not.toHaveClass(/boot-pending/);

  const state = await page.evaluate(() => {
    const rider = document.querySelector<SVGCircleElement>(".wave .rider")!;
    const trace = document.querySelector<SVGPathElement>(".wave .tr")!;
    const today = document.querySelector<SVGLineElement>(".wave .today")!;
    const p = trace.getPointAtLength(trace.getTotalLength() * Number(rider.dataset.todayAt)).matrixTransform(trace.getScreenCTM()!);
    const r = rider.getBoundingClientRect();
    const t = today.getBoundingClientRect();
    return {
      riderAnims: rider.getAnimations().length,
      dx: Math.abs(r.x + r.width / 2 - p.x),
      dy: Math.abs(r.y + r.height / 2 - p.y),
      nearToday: Math.abs(r.x + r.width / 2 - t.x),
    };
  });
  expect(state.riderAnims).toBe(0);
  // The brain draws one still frame and runs no animation loop.
  await expect(brain(page)).toHaveAttribute("data-ready", "", NAV);
  await expect(brain(page)).toHaveAttribute("data-motion", "still");
  await page.evaluate(() => ((window as unknown as { rafs: number }).rafs = 0));
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => (window as unknown as { rafs: number }).rafs)).toBeLessThan(3);
  // The still frame is drawn: the canvas isn't blank.
  const lit = await brain(page)
    .locator("canvas")
    .evaluate((c: HTMLCanvasElement) => {
      const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4 * 97) if (d[i] + d[i + 1] + d[i + 2] > 200) n++;
      return n;
    });
  expect(lit).toBeGreaterThan(50);
  expect(state.dx).toBeLessThan(1.5);
  expect(state.dy).toBeLessThan(1.5);
  expect(state.nearToday).toBeLessThan(8); // on today's peak, by the dashed today line
  await context.close();
});

test("finishing a module shows the module-complete state", async ({ page }) => {
  const now = Date.now();
  await sql(U0.map((k, i) => ({ sql: "INSERT OR REPLACE INTO lesson_progress VALUES (?, 'completed', 3, ?, ?)", args: [k, now - (3 - i) * 60_000, now - (2 - i) * 60_000] })));
  await open(page);
  await expect(item(page, "Continue")).toContainText("U0 complete");
  await expect(readout(page).getByRole("heading", { name: "Module complete" })).toBeVisible();
  await expect(readout(page).getByRole("link", { name: /Next: U1\.1/ })).toBeVisible();
  await expect(item(page, "Missions")).toContainText(`3/${CORE.length} core lessons · 2 optional`);
  await expect(page.getByRole("img", { name: new RegExp(`5 done\\. Current lesson U1\\.1 `) })).toBeVisible();
});

/** Mid-course: U0 and U1.1 done (U1.1's cards come due), U1.2 in progress. */
async function seedMidCourse() {
  const now = Date.now();
  await sql([
    ...[...U0, U1[0]].map((k, i) => ({ sql: "INSERT OR REPLACE INTO lesson_progress VALUES (?, 'completed', 3, ?, ?)", args: [k, now - (9 - i) * 60_000, now - (8 - i) * 60_000] })),
    { sql: "INSERT OR REPLACE INTO lesson_progress VALUES (?, 'started', 1, ?, NULL)", args: [U1[1], now - 60_000] },
  ]);
}

test("every menu item lights its own part of the brain, on hover and on focus", async ({ page }) => {
  await seedMidCourse();
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  await expect(item(page, "Continue")).toContainText("U1.2");
  await expect(item(page, "Review")).not.toContainText("Unlocks");
  const net = brain(page);
  await expect(net).toHaveAttribute("data-ready", "", NAV);
  const expected: [string, string][] = [
    ["Continue", "use"], // the current lesson's block
    ["Missions", "missions"], // lessons not done
    ["Labs", "labs"], // lab lessons
    ["Review", "review"], // lessons with reviews due
    ["Your answers", "dim"], // nothing written yet
    ["Codex", "codex"], // lessons that use glossary terms
    ["Progress", "use"], // the focus module's block
  ];
  for (const [name, hl] of expected) {
    await item(page, name).hover();
    await expect(net).toHaveAttribute("data-highlight", hl);
    if (SHOTS) {
      await page.mouse.move(1, 1); // keep the selection, drop the hover tooltip's cursor
      await page.waitForTimeout(450); // the 300ms fade
      await page.screenshot({ path: `${SHOTS}/home-hl-${name.toLowerCase()}.png` });
    }
  }
  // Focus does the same, from another item.
  for (const [name, hl] of [...expected].reverse()) {
    await item(page, name).focus();
    await expect(net).toHaveAttribute("data-highlight", hl);
  }
});

// ---------- the lesson card ----------

const card = (page: Page) => page.getByRole("dialog");
const explore = (page: Page) => page.getByRole("button", { name: "Explore lessons" });

type Node = { key: string; x: number; y: number };
/** The nodes that can be clicked right now, in viewport coordinates (`holoNodes` on the canvas host). */
const frontNodes = (page: Page) =>
  page.evaluate(() => {
    const host = document.querySelector<HTMLElement & { holoNodes(): { key: string; x: number; y: number; front: boolean }[] }>(".holo-host")!;
    const r = host.getBoundingClientRect();
    return host
      .holoNodes()
      .filter((n) => n.front)
      .map((n) => ({ key: n.key, x: r.left + n.x, y: r.top + n.y }))
      .filter((n) => document.elementFromPoint(n.x, n.y)?.closest(".holo-host"));
  }) as Promise<Node[]>;

/** Hovers the node `pick` chooses (which holds the brain still), then clicks it. Returns its key. */
async function clickNode(page: Page, pick: (nodes: Node[]) => Node) {
  let n = pick(await frontNodes(page));
  await page.mouse.move(n.x, n.y);
  await page.waitForTimeout(200);
  const [x, y] = [n.x, n.y];
  // The spin may have carried a neighbour under the cursor: click the nearest node, wherever it is now.
  n = (await frontNodes(page)).reduce((a, b) => (Math.hypot(a.x - x, a.y - y) <= Math.hypot(b.x - x, b.y - y) ? a : b));
  await page.mouse.click(n.x, n.y);
  return n.key;
}
const leftmost = (ns: Node[]) => ns.reduce((a, b) => (a.x < b.x ? a : b));
const rightmost = (ns: Node[]) => ns.reduce((a, b) => (a.x > b.x ? a : b));
const topmost = (ns: Node[]) => ns.reduce((a, b) => (a.y < b.y ? a : b));

/** An empty spot on the stage: the canvas corner, away from every node. */
const emptySpot = async (page: Page) => {
  const b = (await brain(page).boundingBox())!;
  return { x: b.x + b.width - 30, y: b.y + 40 };
};

async function openReady(page: Page, size = { width: 1280, height: 900 }) {
  await seedMidCourse();
  await page.setViewportSize(size);
  await open(page);
  await expect(brain(page)).toHaveAttribute("data-ready", "", NAV);
  await brain(page).scrollIntoViewIfNeeded();
}
const shot = async (page: Page, name: string) => {
  if (!SHOTS) return;
  await page.waitForTimeout(800); // the turn and the lock-on
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
};
const noSidewaysScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

/** The card is wholly inside the brain's column and leaves its node uncovered. */
async function expectCardClear(page: Page, key: string) {
  const [c, b] = [(await card(page).boundingBox())!, (await brain(page).boundingBox())!];
  const m = (await menu(page).boundingBox())!;
  expect(c.x).toBeGreaterThanOrEqual(m.x + m.width - 1);
  expect(c.x + c.width).toBeLessThanOrEqual(b.x + b.width);
  expect(c.y).toBeGreaterThanOrEqual(b.y);
  expect(c.y + c.height).toBeLessThanOrEqual(b.y + b.height);
  // The turn lands on the next drawn frame.
  await expect.poll(async () => (await frontNodes(page)).map((n) => n.key)).toContain(key);
}

test("clicking a node opens its lesson card, and the link goes to the lesson", async ({ page }) => {
  await openReady(page);
  await expect(card(page)).toHaveCount(0);
  const key = await clickNode(page, leftmost);
  await expect(card(page)).toBeVisible();
  await expect(card(page)).toBeFocused();
  await expectCardClear(page, key);
  await shot(page, "card-1280-left");

  // The brain holds still: the node is where it was a moment ago.
  const at = async (k: string) => (await frontNodes(page)).find((n) => n.key === k)!;
  await page.waitForTimeout(900); // whatever was left of the spin
  const a = await at(key);
  await page.waitForTimeout(600);
  const b = await at(key);
  expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(1.5);

  // Clicking another node swaps the card.
  const second = await clickNode(page, topmost);
  expect(second).not.toBe(key);
  await expect(card(page)).toHaveCount(1);
  await expectCardClear(page, second);
  await shot(page, "card-1280-top");

  // Step to a known lesson: the current one is U1.2, seeded as in progress.
  await page.keyboard.press("Escape");
  await explore(page).focus();
  await page.keyboard.press("Enter");
  await expect(card(page).getByRole("heading")).toHaveText(/^U1\.2 /);
  await expect(card(page)).toContainText("In progress");
  await expect(card(page)).toContainText(/\d+ min/);
  await expect(card(page).locator(".hc-mod")).toHaveText("Agent craft");
  await expect(card(page).locator(".hc-sum")).not.toBeEmpty();
  await card(page).getByRole("button", { name: "Previous lesson" }).click();
  await expect(card(page).getByRole("heading")).toHaveText(/^U1\.1 /);
  await expect(card(page)).toContainText("Done");
  await expect(card(page)).toContainText("Review due");
  await expect(card(page).getByRole("link", { name: "Open again" })).toHaveAttribute("href", `/m/${U1[0]}`);
  await shot(page, "card-1280-due");
  await card(page).getByRole("button", { name: "Next lesson" }).click();
  await card(page).getByRole("link", { name: "Continue lesson" }).click();
  await expect(page).toHaveURL(new RegExp(`/m/${U1[1]}$`), NAV);
});

test("a drag turns the brain and never opens a card; the open card follows its node, then closes behind", async ({ page }) => {
  await openReady(page);
  const front = await frontNodes(page);
  const n = rightmost(front);
  await page.mouse.move(n.x, n.y);
  await page.mouse.down();
  await page.mouse.move(n.x - 60, n.y, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(150);
  await expect(card(page)).toHaveCount(0);

  const key = await clickNode(page, rightmost);
  await expect(card(page)).toBeVisible();
  await expectCardClear(page, key);
  await shot(page, "card-1280-right");
  const before = (await card(page).boundingBox())!;
  // Drag from an empty part of the canvas, a little: the card moves with its node.
  const e = await emptySpot(page);
  await page.mouse.move(e.x, e.y);
  await page.mouse.down();
  await page.mouse.move(e.x - 30, e.y + 30, { steps: 5 });
  await page.waitForTimeout(120);
  await expect(card(page)).toBeVisible();
  const after = (await card(page).boundingBox())!;
  expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeGreaterThan(5);
  // Half a turn: the node is behind the brain, and its card has gone.
  await page.mouse.move(e.x - 400, e.y + 30, { steps: 20 });
  await expect(card(page)).toHaveCount(0);
  await page.mouse.up();
});

test("the card closes with Esc, its button and a click on empty space, and focus lands on Explore lessons", async ({ page }) => {
  await openReady(page);
  const closers: (() => Promise<unknown>)[] = [
    () => page.keyboard.press("Escape"),
    () => card(page).getByRole("button", { name: "Close" }).click(),
    async () => {
      const e = await emptySpot(page);
      await page.mouse.click(e.x, e.y);
    },
  ];
  for (const shut of closers) {
    await clickNode(page, (ns) => ns[Math.floor(ns.length / 2)]);
    await expect(card(page)).toBeFocused();
    await shut();
    await expect(card(page)).toHaveCount(0);
    await expect(explore(page)).toBeFocused();
  }
  // Non-modal: the menu works with the card open, and closing then leaves focus where it is.
  await clickNode(page, leftmost);
  await item(page, "Labs").focus();
  await expect(card(page)).toBeVisible();
  await expect(readout(page)).toHaveAttribute("data-readout", "labs");
  await page.keyboard.press("Escape");
  await expect(card(page)).toHaveCount(0);
  await expect(item(page, "Labs")).toBeFocused();
});

test("the keyboard walks the lessons, bringing each one to the front", async ({ page }) => {
  await openReady(page);
  await explore(page).focus();
  await expect(explore(page)).toBeInViewport();
  await shot(page, "explore-button");
  await page.keyboard.press("Enter");
  await expect(card(page)).toBeFocused();
  await expect(card(page).getByRole("heading")).toHaveText(/^U1\.2 /);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const next = card(page).getByRole("button", { name: "Next lesson" });
  await expect(next).toBeFocused();
  await page.waitForTimeout(800);
  const start = (await next.boundingBox())!;
  const codes = ["U1\\.3", "U1\\.4", "U1\\.5", "U1\\.6", "U2\\.1"];
  for (const code of codes) {
    await page.keyboard.press("Enter");
    await expect(card(page).getByRole("heading")).toHaveText(new RegExp(`^${code} `));
    await expect(next).toBeFocused();
    await expect(page.locator(".holo-ui [aria-live]")).toHaveText(/, Not started$/);
    await page.waitForTimeout(800);
    // The lesson's node ends up in front, beside the card, and the buttons don't move away.
    const b = (await next.boundingBox())!;
    expect(Math.hypot(b.x - start.x, b.y - start.y)).toBeLessThan(2);
    const c = (await card(page).boundingBox())!;
    const box = (await brain(page).boundingBox())!;
    const href = (await card(page).getByRole("link", { name: "Start lesson" }).getAttribute("href"))!;
    const node = (await frontNodes(page)).find((n) => `/m/${n.key}` === href); // facing the viewer, not under the card
    expect(node, `${code} faces the viewer`).toBeDefined();
    expect(Math.abs(node!.x - (box.x + box.width / 2))).toBeLessThan(140);
    expect(c.x + c.width).toBeLessThanOrEqual(box.x + box.width);
  }
  await shot(page, "card-1280-walk");
});

test("an unwritten lesson says so and offers nothing to open", async ({ page }) => {
  test.skip(LESSONS.every((l) => l.written), "Every lesson is written.");
  await openReady(page);
  await explore(page).focus();
  await page.keyboard.press("Enter");
  // Step back from wherever the card opened, past the first lesson and round to the last, until a lesson isn't written.
  const pos = card(page).locator(".hc-pos");
  const position = (i: number) => new RegExp(`^Lesson ${i + 1}/ of ${LESSONS.length}$`);
  let i = Number((await pos.textContent())!.match(/\d+/)![0]) - 1;
  do {
    i = (i - 1 + LESSONS.length) % LESSONS.length;
    await card(page).getByRole("button", { name: "Previous lesson" }).click();
    await expect(pos).toHaveText(position(i));
  } while (LESSONS[i].written);
  await expect(card(page)).toContainText("Coming later");
  await expect(card(page)).toContainText("nothing to open yet");
  await expect(card(page).locator(".btn")).toHaveCount(0);
  await expect(card(page).getByRole("link", { name: "See the module" })).toHaveAttribute("href", `/m/${LESSONS[i].module}`);
  await shot(page, "card-1280-unwritten");
});

test("with motion off the card still opens, turns the brain and draws its lock", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await openReady(page);
  await expect(brain(page)).toHaveAttribute("data-motion", "still");
  const pixels = () => brain(page).locator("canvas").evaluate((c: HTMLCanvasElement) => c.toDataURL().length + c.toDataURL().slice(-4000));
  const blank = await pixels();
  const key = await clickNode(page, leftmost);
  await expect(card(page)).toBeVisible();
  await expectCardClear(page, key);
  const locked = await pixels();
  expect(locked).not.toBe(blank);
  // Next turns the brain at once, without a loop.
  await card(page).getByRole("button", { name: "Next lesson" }).click();
  expect(await pixels()).not.toBe(locked);
  await shot(page, "card-1280-still");
  await page.keyboard.press("Escape");
  await expect(card(page)).toHaveCount(0);
  await context.close();
});

for (const width of [1280, 390])
  test(`the open card passes axe and fits (${width}px)`, async ({ browser }) => {
    const context = await browser.newContext({ hasTouch: width === 390, viewport: { width, height: 844 } });
    const page = await context.newPage();
    await openReady(page, { width, height: 844 });
    if (width === 390) {
      // On a phone the menu and the track question come first, so the brain starts below the fold.
      await brain(page).scrollIntoViewIfNeeded();
      for (const [name, pick] of [["left", leftmost], ["right", rightmost], ["top", topmost]] as const) {
        // Tap a little off-centre: a finger's reach is wider than the dot.
        let hit = false;
        for (let i = 0; i < 4 && !hit; i++) {
          const n = pick(await frontNodes(page));
          await page.touchscreen.tap(n.x + 6, n.y - 6);
          hit = await card(page).waitFor({ timeout: 1500 }).then(() => true, () => false);
        }
        expect(hit).toBe(true);
        await expect(card(page)).toBeInViewport({ ratio: 0.99 });
        const [c, b] = [(await card(page).boundingBox())!, (await brain(page).boundingBox())!];
        expect(c.x).toBeGreaterThanOrEqual(0);
        expect(c.x + c.width).toBeLessThanOrEqual(width);
        expect(c.y).toBeGreaterThan(b.y + b.height * 0.7); // docked over the projector, below the brain
        await noSidewaysScroll(page);
        await shot(page, `card-390-${name}`);
      }
    } else await clickNode(page, leftmost);
    await expect(card(page)).toBeVisible();
    await page.waitForTimeout(300);
    await noSidewaysScroll(page);
    await expectNoAxeViolations(page);
    await context.close();
  });

test("the Progress readout's button shows its whole label", async ({ page }) => {
  await openReady(page);
  await item(page, "Progress").focus();
  const btn = readout(page).getByRole("link", { name: "Mastery and rhythm" });
  await expect(btn).toBeVisible();
  const over = await btn.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const t = range.getBoundingClientRect(), b = el.getBoundingClientRect();
    return Math.max(b.left - t.left, t.right - b.right);
  });
  expect(over).toBeLessThanOrEqual(0);
  expect((await btn.boundingBox())!.height).toBeLessThan(50); // on one line
  if (SHOTS) await readout(page).screenshot({ path: `${SHOTS}/readout-progress.png` });
});

for (const width of [1280, 390]) {
  test(`home passes axe and doesn't scroll sideways (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    await expect(brain(page)).toHaveAttribute("data-ready", "", NAV);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await expectNoAxeViolations(page);
    // Every readout passes too.
    for (const name of ["Missions", "Labs", "Review", "Codex", "Progress"]) {
      await item(page, name).focus();
      await expect(readout(page)).toBeVisible();
    }
    await expectNoAxeViolations(page);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/home-${width}.png`, fullPage: true });
  });
}
