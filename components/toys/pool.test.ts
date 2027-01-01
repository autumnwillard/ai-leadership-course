import { describe, expect, it } from "vitest";
import { board, EMPTY, FAULTS, flag, KINDS, machine, MOST, press, size, type FaultId, type Group } from "./pool-model";

const g = (x: Partial<Group>): Group => ({ ...EMPTY, ...x });
const n = [0, 1, 2, 3, 4, 5, 6];
const groups = n.flatMap((adult) => n.flatMap((child) => n.flatMap((senior) => n.map((baby): Group => ({ adult, child, senior, baby }))))).filter((x) => size(x) <= MOST);

describe("the ticket machine", () => {
  it("charges what the board says", () => {
    expect(board(g({ adult: 2, child: 2 }))).toBe(15);
    expect(board(g({ adult: 2, child: 3 }))).toBe(18);
    expect(board(g({ adult: 1, child: 2, senior: 1, baby: 1 }))).toBe(16);
  });

  it("is right about what the agent said it tried", () => {
    for (const x of [g({ adult: 1 }), g({ adult: 2, child: 2 })]) expect(machine(x, [])).toBe(board(x));
  });

  it("is right about most ordinary groups, so you have to choose what to try", () => {
    const plain = groups.filter((x) => !x.baby && !(x.adult >= 2 && x.child > 2));
    for (const x of plain) expect(machine(x, [])).toBe(board(x));
  });

  it("shows each fault with one kind of group, and names it", () => {
    expect(flag(g({ adult: 1, baby: 1 }), machine(g({ adult: 1, baby: 1 }), []), [])).toBe("baby");
    expect(flag(g({ adult: 2, child: 3 }), machine(g({ adult: 2, child: 3 }), []), [])).toBe("family");
    const off = press(g({ adult: 2 }), 12, "adult", -1, []);
    expect(off.shown).toBe(12);
    expect(flag(off.group, off.shown, [])).toBe("off");
  });

  it("never blames a fault you've already found, and is right once all three are", () => {
    for (const found of [[], ["baby"], ["family"], ["baby", "family"]] as FaultId[][])
      for (const x of groups) {
        const f = flag(x, machine(x, found), found);
        if (f) expect(found).not.toContain(f);
      }
    for (const x of groups) {
      expect(machine(x, FAULTS)).toBe(board(x));
      for (const k of KINDS) if (x[k.id]) expect(press(x, board(x), k.id, -1, FAULTS).shown).toBe(board({ ...x, [k.id]: x[k.id] - 1 }));
    }
  });
});
