import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// L1.7's two toys, by keyboard, on a phone and a desktop: "Keep somebody above the ridge" (everybody on agents, everybody by hand, two good endings) and "Keep five lamps lit".
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 120_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

async function open(page: Page, width: number, name: string) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/m/l1-leading-adoption/07-a-team-of-people-and-agents");
  await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
  const t = page.getByRole("region", { name, exact: true });
  const shot = async (n: string) => {
    if (!SHOTS) return;
    await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" });
    await t.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1300);
    await t.screenshot({ path: `${SHOTS}/${width}-${n}.png` });
  };
  return { t, shot };
}

for (const width of [1280, 390]) {
  test(`ridge: nobody saw it, too slow, and two good endings (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Keep somebody above the ridge");
    const status = t.getByRole("status");
    /** One letter for each person: h by hand, a with agents. */
    const half = async (code: string) => {
      for (const [i, c] of [...code].entries()) {
        const radio = t.getByRole("radiogroup").nth(i).getByRole("radio", { name: c === "h" ? "By hand" : "Agents" });
        if (!(await radio.isChecked())) {
          await radio.press("Space");
          await expect(radio).toBeChecked();
        }
      }
    };
    const next = () => t.getByRole("button", { name: /^(Go on|Finish)/ }).press("Enter");
    const play = async (plan: string, shots: Record<number, string> = {}) => {
      for (const [i, code] of plan.split(" ").entries()) {
        await half(code);
        if (shots[i]) await shot(shots[i]);
        await next();
        await expect(t.getByRole("heading", { level: 4 })).toBeFocused();
      }
    };
    const again = () => t.getByRole("button", { name: "Start the first winter again" }).press("Enter");

    await expect(status).toContainText("130 plans for 80 towns");
    await shot("ridge-1-start");
    await play("aaaa aaaa aaaa aaaa aaaa aaaa", { 4: "ridge-2-fading" });
    await expect(t.getByRole("heading", { name: "Nobody saw it coming" })).toBeVisible();
    await expect(status).toContainText("Your first winter was the best");
    await shot("ridge-3-blind");
    await clean(page);

    await again();
    await play("hhhh hhhh hhhh hhhh hhhh hhhh");
    await expect(t.getByRole("heading", { name: "Somebody saw it, and too many towns had waited" })).toBeVisible();
    await expect(status).toContainText("can't reach 80 towns");
    await shot("ridge-4-behind");

    await again();
    await play("ahhh ahha hahh hahh aaha aaaa", { 0: "ridge-5-climbing", 1: "ridge-6-guide" });
    await expect(t.getByRole("heading", { name: "One person saw it coming" })).toBeVisible();
    await expect(status).toContainText("10 towns went without a plan");
    await expect(status).toContainText("it all depended on Mio");
    await shot("ridge-7-one");
    await clean(page);

    await t.getByRole("button", { name: "Go back half a winter" }).press("Enter");
    await expect(t.getByRole("heading", { name: "Winter 3, after New Year" })).toBeFocused();
    await next();
    await again();
    await play("ahhh hahh hahh haha haha aaaa");
    await expect(t.getByRole("heading", { name: "Two people saw it coming" })).toBeVisible();
    await expect(status).toContainText("30 towns went without a plan");
    await shot("ridge-8-two");
  });

  test(`joins: a different person for each team (${width}px)`, async ({ page }) => {
    const { t, shot } = await open(page, width, "Keep five lamps lit");
    const status = t.getByRole("status");
    const pick = (name: string | RegExp) => t.getByRole("radio", { name }).press("Space");
    await expect(status).toContainText("all five are lit");
    await shot("joins-1-start");
    await pick(/^Vera/);
    await pick("In two years");
    await expect(status).toContainText("2 of the five are dark");
    await shot("joins-2-dark");
    await pick(/^Amir/);
    await expect(status).toContainText("turn down 20 schools");
    await shot("joins-3-amir");
    await clean(page);
    await pick("Kofi");
    await expect(status).toContainText("1 of the five is dark");
    await pick(/^Jo/);
    await expect(status).toContainText("all five are lit");
  });
}
