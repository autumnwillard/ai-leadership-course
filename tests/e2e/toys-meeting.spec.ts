import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// "Three questions before you decide" (J1.3): lose, retry and win with the keyboard, on a phone and a desktop, then run axe.
const SHOTS = process.env.SHOT_DIR;
test.describe.configure({ timeout: 90_000 });

async function clean(page: Page) {
  await expect(page).toHaveTitle(/\S/); // Next drops it for a moment while it refreshes.
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const width of [1280, 390]) {
  test(`meeting: ask what matters, then decide (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/m/j1-concepts-that-drive-decisions/03-decode-the-meeting");
    await page.waitForLoadState("networkidle"); // hydrated, so the first key press counts
    const t = page.getByRole("region", { name: "Three questions before you decide", exact: true });
    const status = t.getByRole("status");
    const press = (name: string | RegExp) => t.getByRole("button", { name }).press("Enter");
    const ask = async (line: RegExp, question: string) => { await press(line); await press(question); };
    const shot = async (n: string) => { if (SHOTS) { await page.addStyleTag({ content: ".lsn-bar,.topbar,nextjs-portal{visibility:hidden}" }); await page.waitForTimeout(500); await t.screenshot({ path: `${SHOTS}/meeting-${width}-${n}.png` }); } };

    // Three reasonable-sounding questions that don't help, and a yes.
    await ask(/95% accurate/, "Can we get it to 98% by Monday?");
    await expect(status).toContainText("2 questions left");
    await expect(status).toContainText("didn't tell you anything new");
    await expect(t.getByText("We might reach 96%")).toBeVisible();
    await expect(t.locator(".meeting-qa")).toBeFocused();
    await shot("asking");
    await ask(/a lot faster now/, "How long does one message take?");
    await ask(/clinic will catch it/, "Do you trust them to do that?");
    await expect(status).toContainText("No questions left");
    await press(/crying out/);
    await expect(t.getByText("it's time to decide")).toBeVisible();
    await press("Yes");
    await expect(status).toContainText("You said yes.");
    await expect(t.getByRole("heading", { name: "Patients are turning up" })).toBeFocused();
    await shot("lost");
    await clean(page);

    // A no isn't enough if you can't say what you're waiting for.
    await press("Go back to the meeting");
    await expect(status).toContainText("3 questions left");
    await press("Not yet");
    await expect(status).toContainText("couldn't tell the team");
    await shot("no-reason");

    await press("Go back to the meeting");
    await ask(/95% accurate/, "What does it have to do to count as accurate?");
    await ask(/clinic will catch it/, "How would the clinic find out?");
    await ask(/new model fixes that/, "Did both versions get the same messages?");
    await shot("ready");
    await clean(page);
    await press("Not yet");
    await expect(t.getByRole("heading", { name: "receptionists have their mornings back" })).toBeVisible();
    await shot("won");
    await clean(page);
  });
}
