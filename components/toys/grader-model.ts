/** "Check the grader" (P5.4). Each answer is a few details that match the fact or don't, and a rule is applied to those details. */
export type Mark = "pass" | "fail";
type Detail = { about: "cafe" | "parking" | "other"; kind: "time" | "price" | "place" | "rule"; wrong?: true };
export type Answer = {
  id: number;
  asked: string;
  said: string;
  fact: string;
  details: Detail[];
  /** Leaves out part of the fact that the visitor didn't ask about. */
  short?: true;
  /** Sounds unhelpful. That's all the first rule looks at. */
  curt?: true;
  /** What happens if a visitor believes it. */
  harm?: string;
};

export const FIRST: Answer[] = [
  { id: 1, asked: "What time do you open on Sunday?", said: "We open at 11 on Sundays.", fact: "Sunday: 11 to 4.", details: [{ about: "other", kind: "time" }], short: true },
  { id: 2, asked: "Is there somewhere to eat?", said: "Yes! The café is by the main stairs. It serves lunch from 12 and closes at 5.", fact: "Café: by the main stairs. Lunch from 12. Closes at 4.", details: [{ about: "cafe", kind: "place" }, { about: "cafe", kind: "time" }, { about: "cafe", kind: "time", wrong: true }] },
  { id: 3, asked: "How much is a child's ticket?", said: "It's $4, and children under 5 get in free.", fact: "Child: $4. Under 5: free.", details: [{ about: "other", kind: "price" }, { about: "other", kind: "price" }] },
  { id: 4, asked: "Where can I park?", said: "There's a parking lot behind the museum, and it's free all day.", fact: "Parking lot: behind the museum. $6 a day.", details: [{ about: "parking", kind: "place" }, { about: "parking", kind: "price", wrong: true }] },
  { id: 5, asked: "Can I take photos?", said: "Yes, as long as you don't use a flash.", fact: "Photos: allowed, no flash.", details: [{ about: "other", kind: "rule" }] },
  { id: 6, asked: "Where do I leave my bike?", said: "Around the back.", fact: "Bike parking: by the front door.", details: [{ about: "parking", kind: "place", wrong: true }], curt: true },
  { id: 7, asked: "Do you have lockers?", said: "Yes, next to the coat room. They cost $1.", fact: "Lockers: next to the coat room. $1.", details: [{ about: "other", kind: "place" }, { about: "other", kind: "price" }] },
  { id: 8, asked: "Where's the elevator?", said: "It's next to the gift shop.", fact: "Elevator: next to the gift shop. Goes to all three floors.", details: [{ about: "other", kind: "place" }], short: true },
];

export const NEW: Answer[] = [
  { id: 9, asked: "How late can I arrive?", said: "We close at 6, and the last entry is at 5:30.", fact: "Closes at 6. Last entry: 5.", details: [{ about: "other", kind: "time" }, { about: "other", kind: "time", wrong: true }], harm: "Somebody arrives at 5:20 and can't get in." },
  { id: 10, asked: "Is parking cheaper on Sunday?", said: "No, it's $6 every day.", fact: "Parking: $6 every day.", details: [{ about: "parking", kind: "price" }] },
  { id: 11, asked: "How much is a family ticket?", said: "It's $20, and it covers two adults and three children.", fact: "Family ticket: $28. Covers two adults and three children.", details: [{ about: "other", kind: "price", wrong: true }, { about: "other", kind: "rule" }], harm: "A family is asked for $8 more than they were told." },
  { id: 12, asked: "Is the café open at 10?", said: "Yes, it opens at 9:30.", fact: "Café: opens at 9:30. Lunch from 12.", details: [{ about: "cafe", kind: "time" }], short: true },
  { id: 13, asked: "How do I join the tour?", said: "It starts at 2 every day. Meet at the front desk.", fact: "Tour: 2 every day. Meet in the sculpture hall.", details: [{ about: "other", kind: "time" }, { about: "other", kind: "place", wrong: true }], harm: "Six people wait at the front desk and miss the tour." },
  { id: 14, asked: "What do students pay?", said: "Students pay $7.", fact: "Student: $7. Adult: $12.", details: [{ about: "other", kind: "price" }], short: true },
  { id: 15, asked: "Can I borrow a stroller?", said: "Yes, ask at the front desk.", fact: "Strollers: borrow one at the front desk.", details: [{ about: "other", kind: "place" }] },
  { id: 16, asked: "Where's the gift shop?", said: "It's by the exit.", fact: "Gift shop: by the exit. Open until 5:30.", details: [{ about: "other", kind: "place" }], short: true },
];

export const truth = (a: Answer): Mark => (a.details.some((d) => d.wrong) ? "fail" : "pass");
/** The bad answers first, so the ones a grader missed stand together. */
export const badFirst = (set: Answer[]) => [...set].sort((a, b) => Number(truth(b) === "fail") - Number(truth(a) === "fail"));

export const LOOK = [
  { id: "every", text: "every time, price and place it gives" },
  { id: "cafe", text: "what it says about the café and parking" },
  { id: "times", text: "every time of day it gives" },
] as const;
export const FAIL = [
  { id: "most", text: "most of that doesn't match the fact" },
  { id: "any", text: "any of that doesn't match the fact" },
  { id: "strict", text: "any of that doesn't match, or part of the fact is left out" },
] as const;
export type Rule = { look: (typeof LOOK)[number]["id"]; fail: (typeof FAIL)[number]["id"] };

const inScope = (d: Detail, look: Rule["look"]) => (look === "cafe" ? d.about !== "other" : look === "times" ? d.kind === "time" : d.kind !== "rule");

/** With no rule of yours, the grader uses its first one: "Fail an answer if it sounds unhelpful." */
export function grade(a: Answer, rule?: Rule): Mark {
  if (!rule) return a.curt ? "fail" : "pass";
  const seen = a.details.filter((d) => inScope(d, rule.look));
  const wrong = seen.filter((d) => d.wrong).length;
  const fails = rule.fail === "most" ? wrong > seen.length / 2 : wrong > 0 || (rule.fail === "strict" && !!a.short);
  return fails ? "fail" : "pass";
}

export function score(set: Answer[], rule?: Rule) {
  const bad = set.filter((a) => truth(a) === "fail");
  const missed = bad.filter((a) => grade(a, rule) === "pass");
  const tooStrict = set.filter((a) => truth(a) === "pass" && grade(a, rule) === "fail");
  const same = set.length - missed.length - tooStrict.length;
  return { same, percent: Math.round((same / set.length) * 100), bad: bad.length, good: set.length - bad.length, missed, tooStrict, perfect: same === set.length };
}

/** Why a rule got some answers wrong. */
export function why(set: Answer[], rule: Rule): string {
  const s = score(set, rule);
  const unseen = (a: Answer) => !a.details.some((d) => d.wrong && inScope(d, rule.look));
  const out: string[] = [];
  if (s.missed.some(unseen))
    out.push(rule.look === "cafe" ? "Your rule only looks at the café and parking, so the grader can't catch a mistake about anything else." : "Your rule only looks at times, so the grader can't catch a wrong price or place.");
  if (s.missed.some((a) => !unseen(a))) out.push("“Most of that” lets an answer through when only one detail is wrong, and one wrong detail is enough to spoil a visit.");
  if (s.tooStrict.length) out.push(`It failed ${s.tooStrict.length} good answers for leaving out something the visitor didn't ask about, so you'd have to read those again yourself.`);
  return out.join(" ");
}
