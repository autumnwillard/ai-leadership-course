import { describe, expect, it } from "vitest";
import { cut, email, FACTS, MAIL, NEEDS, READS, START, tell, verdict, type Draft, type LineId } from "./inbox-model";

const all = MAIL.map((l) => l.id);
const sets = (ids: LineId[]) => Array.from({ length: 2 ** ids.length }, (_, n) => ids.filter((_, i) => n & (1 << i)));
/** Every draft you can reach: any facts told, and any of the rest cut. */
const drafts: Draft[] = sets(FACTS).flatMap((told) => sets(all.filter((id) => !told.includes(id))).map((c) => ({ told, cut: c })));
const tellAll = (ids: LineId[]) => ids.reduce(tell, START);

describe("the email to Ingrid", () => {
  it("is won only with what she needs, and with the empty thank-you cut", () => {
    for (const d of drafts) {
      const ids = email(d).map((r) => r.id);
      expect(verdict(d).kind === "won").toBe(d.told.length === NEEDS.length && NEEDS.every((n) => d.told.includes(n)) && ids.length === NEEDS.length);
    }
    expect(verdict(cut(tellAll(NEEDS), "thanks"))).toEqual({ kind: "won" });
  });

  it("can't be won by cutting alone, or by telling alone", () => {
    for (const d of drafts.filter((d) => !d.told.length || !d.cut.length)) expect(verdict(d).kind).not.toBe("won");
  });

  it("hides the plan for her board when you tell the AI everything", () => {
    const rows = email(tellAll(FACTS));
    expect(rows.length).toBeGreaterThan(READS);
    expect(rows.at(-1)).toMatchObject({ id: "board", read: false });
    expect(verdict(tellAll(FACTS)).kind).toBe("unread");
  });

  it("gives a fact back when you cut its line, and doesn't bring the filler back", () => {
    const d = cut(tell(START, "date"), "date");
    expect(d.told).toEqual([]);
    expect(email(d).some((r) => r.id === "date")).toBe(false);
    expect(email(tell(d, "date")).find((r) => r.id === "date")?.good).toBe(true);
  });

  it("offers every fact once", () => expect([...FACTS].sort()).toEqual(MAIL.filter((l) => l.fact).map((l) => l.id).sort()));
});
