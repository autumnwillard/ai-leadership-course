import { describe, expect, it } from "vitest";
import { suggestionHref, suggestionReason, suggestModules, type DiagnosticAnswer, type DiagnosticModule } from "./diagnostic";

const questions = [
  { id: "q1", informs: ["a", "b"] },
  { id: "q2", informs: ["a", "c"] },
  { id: "q3", informs: ["b", "c"] },
  { id: "q4", informs: ["d"] },
  { id: "q5", informs: ["e", "f"] },
];
const mod = (id: string, over: Partial<DiagnosticModule> = {}): DiagnosticModule => ({ id, written: true, quiz: true, ...over });
const modules = ["a", "b", "c", "d", "e", "f"].map((id) => mod(id));
const right = (confidence: DiagnosticAnswer["confidence"] = "sure"): DiagnosticAnswer => ({ correct: true, confidence });
const wrong = (confidence: DiagnosticAnswer["confidence"] = "unsure"): DiagnosticAnswer => ({ correct: false, confidence });

const rec = (answers: Record<string, DiagnosticAnswer>, ms = modules) => suggestModules(questions, answers, ms).map((s) => `${s.moduleId}:${s.action}`);

describe("suggestModules", () => {
  it("suggests the quiz first after two right answers without a guess, and never on one", () => {
    expect(rec({ q1: right(), q2: right("unsure"), q3: right(), q4: right() })).toEqual(["a:quiz", "b:quiz", "c:quiz"]);
    expect(rec({ q1: right("guess"), q2: right(), q3: right() })).toEqual(["c:quiz"]);
  });

  it("suggests a module after a confident miss, or half or more wrong", () => {
    expect(rec({ q1: wrong("sure"), q2: right(), q3: right() })).toEqual(["a:start", "b:start", "c:quiz"]);
    expect(rec({ q1: wrong(), q2: right(), q3: right() })).toEqual(["a:start", "b:start", "c:quiz"]);
  });

  it("keeps to three when everything is wrong, in course order, confident misses first to be kept", () => {
    const all = Object.fromEntries(questions.map((q) => [q.id, wrong()]));
    expect(rec(all)).toEqual(["a:start", "b:start", "c:start"]);
    expect(rec({ ...all, q5: wrong("sure") })).toEqual(["a:start", "e:start", "f:start"]);
  });

  it("leaves out modules with no written lessons, and never sends anyone to a quiz that isn't there", () => {
    expect(rec({ q1: wrong(), q2: wrong() }, [mod("a", { written: false }), mod("b"), mod("c")])).toEqual(["b:start", "c:start"]);
    expect(rec({ q1: right(), q2: right() }, [mod("a", { quiz: false })])).toEqual([]);
  });

  it("gives a reason and a link", () => {
    const [a, , c] = suggestModules(questions, { q1: wrong("sure"), q2: right(), q3: right() }, modules);
    expect(suggestionReason(a)).toMatch(/sure about an answer/);
    expect(suggestionHref(a)).toBe("/m/a");
    expect(suggestionReason(c)).toMatch(/^You got both questions/);
    expect(suggestionHref(c)).toBe("/m/c/quiz");
    expect(suggestionReason(suggestModules(questions, { q4: wrong() }, modules)[0])).toBe("You missed the question about this.");
  });
});
