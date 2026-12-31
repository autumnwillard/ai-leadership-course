import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

// One bad entry in a shared file stops every page that reads it, so load all of it here, the way the app does.
describe("content files load", () => {
  it("modules, lessons, labs, quizzes and cards", async () => {
    const c = await import("./content");
    const course = await c.getCourse();
    const ids = Object.keys(course.moduleMap);
    expect(ids.length).toBeGreaterThan(10);
    for (const id of ids) await c.getQuiz(id);
    await c.getDiagnostic();
    expect((await c.getAllCards()).length).toBeGreaterThan(50);
    expect((await c.getAllLabs()).length).toBeGreaterThan(20);
    await c.getTiers();
  });

  it("facts, glossary and scenarios", async () => {
    const [facts, glossary] = await Promise.all([import("./facts"), import("./glossary")]);
    for (const m of [facts, glossary] as Record<string, unknown>[])
      for (const [name, f] of Object.entries(m)) if (/^get(All)?(Facts|Glossary|Terms)$/.test(name)) expect(await (f as () => Promise<object>)()).toBeTruthy();
  });
});
