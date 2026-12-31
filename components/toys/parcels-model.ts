/** "Sort the changes before anybody reads them" (E3.3). Rules that only see a change from outside send it to one of three lanes. */
export type Lane = "checks" | "ai" | "person";
export const LANES: { id: Lane; name: string; short: string; does: string }[] = [
  { id: "checks", name: "Checks only", short: "Checks", does: "Goes out once the automatic tests pass" },
  { id: "ai", name: "AI reviewer", short: "AI", does: "A second agent reads it, and can send it back" },
  { id: "person", name: "A person", short: "Person", does: "One of your engineers reads it" },
];
const STRICT: Record<Lane, number> = { checks: 0, ai: 1, person: 2 };

/** Hours your engineers have for reading in a month, and how many rules you can write. */
export const HOURS = 30;
export const MAX_RULES = 6;

type Place = "pay" | "codes" | "signin" | "settings" | "records" | "new" | "app";
type Kind = "words" | "looks" | "tests" | "rename" | "update" | "code";
/** What's wrong with a change. `small` ones are put right within a day. `ai` means the AI reviewer sees it. */
export type Flaw = { out: string; why: string; small?: true; ai?: true };
export type Change = { id: string; name: string; place: Place; kind: Kind; lines: number; hours: number; /** The agent that wrote it called it low risk. */ low: boolean; flaw?: Flaw };

export type PartId = "pay" | "codes" | "signin" | "settings" | "records" | "new" | "words" | "looks" | "tests" | "rename" | "update" | "tiny" | "big" | "low";
export type Part = { id: PartId; text: string; chip: string; sees: (c: Change) => boolean };
const at = (id: Place, chip: string, text: string): Part => ({ id: id as PartId, chip, text, sees: (c) => c.place === id });
const only = (id: Kind, chip: string, text: string): Part => ({ id: id as PartId, chip, text, sees: (c) => c.kind === id });
export const PARTS: { name: string; parts: Part[] }[] = [
  {
    name: "Where it is",
    parts: [
      at("pay", "Payments", "it touches payments"),
      at("codes", "Door codes", "it touches door codes"),
      at("signin", "Sign-in", "it touches sign-in"),
      at("settings", "Settings file", "it touches a settings file"),
      at("records", "Saved records", "it changes or deletes saved records"),
      at("new", "A brand-new part", "it's in a part of the app that's new this month"),
    ],
  },
  {
    name: "What kind it is",
    parts: [
      only("words", "Only words", "it only changes words"),
      only("looks", "Only looks", "it only changes how a screen looks"),
      only("tests", "Only tests", "it only adds tests"),
      only("rename", "Only a rename", "a tool renamed something and changed nothing else"),
      only("update", "Newer outside code", "it only gets a newer version of outside code"),
    ],
  },
  {
    name: "How big it is",
    parts: [
      { id: "tiny", chip: "Under 20 lines", text: "it's under 20 lines", sees: (c) => c.lines < 20 },
      { id: "big", chip: "Over 300 lines", text: "it's over 300 lines", sees: (c) => c.lines > 300 },
    ],
  },
  { name: "What its author says", parts: [{ id: "low", chip: "“Low risk”", text: "the agent that wrote it says it's low risk", sees: (c) => c.low }] },
];
export const ALL_PARTS = PARTS.flatMap((g) => g.parts);
export const partOf = (id: PartId) => ALL_PARTS.find((p) => p.id === id)!;

export type Rule = { part: PartId; lane: Lane };
export type Rules = { list: Rule[]; rest: Lane };
export const START: Rules = { list: [], rest: "person" };

/** If two rules match, the stricter one wins. If none does, it goes where everything else goes. */
export function laneFor(c: Change, rules: Rules): Lane {
  const hits = rules.list.filter((r) => partOf(r.part).sees(c)).map((r) => r.lane);
  return hits.length ? hits.reduce((a, b) => (STRICT[b] > STRICT[a] ? b : a)) : rules.rest;
}
export function toggle(rules: Rules, part: PartId): Rules {
  if (rules.list.some((r) => r.part === part)) return { ...rules, list: rules.list.filter((r) => r.part !== part) };
  return rules.list.length < MAX_RULES ? { ...rules, list: [...rules.list, { part, lane: "person" }] } : rules;
}
export const setLane = (rules: Rules, part: PartId, lane: Lane): Rules => ({ ...rules, list: rules.list.map((r) => (r.part === part ? { ...r, lane } : r)) });

type Row = [name: string, place: Place, kind: Kind, lines: number, hours: number, low?: 1 | 0, flaw?: Flaw];
const month = (key: string, rows: Row[]): Change[] => rows.map(([name, place, kind, lines, hours, low, flaw], i) => ({ id: `${key}${i}`, name, place, kind, lines, hours, low: !!low, flaw }));

export const LAST = month("a", [
  ["Show receipts in two currencies", "pay", "code", 140, 2.5],
  ["Turn off sign-in while we test", "settings", "code", 2, 0.25, 1, { out: "Anybody could open anybody's account for a night.", why: "Two lines in a settings file." }],
  ["Fix a typo on the pay page", "pay", "words", 1, 0.25, 1],
  ["Call every “box” a “locker”", "app", "rename", 900, 4.5],
  ["Let a neighbor pick up your parcel", "codes", "code", 180, 2],
  ["Sort parcels by date", "app", "code", 40, 1],
  ["Rewrite the page about lost codes", "app", "words", 120, 0.75, 1],
  ["Test what happens when a door sticks", "app", "tests", 80, 0.5, 1],
  ["Save a card for next time", "pay", "code", 210, 2.5],
  ["Get the newer map", "app", "update", 6, 0.5, 1],
  ["Sign in with a phone number", "signin", "code", 160, 2],
  ["Make the pickup button bigger", "app", "looks", 9, 0.25, 1],
  ["Delete records of old parcels", "records", "code", 6, 1, 1, { out: "It deleted 212 parcels that were still in lockers.", why: "Six lines that delete saved records." }],
  ["Start late fees after five days", "pay", "code", 22, 1.5],
  ["Allow bigger photos", "settings", "code", 1, 0.25, 1],
  ["Show lockers near you on a map", "app", "code", 260, 2],
  ["Put the help pages into Spanish", "app", "words", 640, 2.5],
  ["Test the reminder emails", "app", "tests", 120, 0.75],
  ["Send a new code after three wrong tries", "codes", "code", 35, 2],
  ["Darker colors at night", "app", "looks", 330, 2.5],
  ["Add the weight of each parcel", "records", "code", 18, 1],
  ["Reword the reminder email", "app", "words", 8, 0.25, 1],
  ["Stay signed in for a month", "signin", "code", 8, 1],
  ["Load the parcel list faster", "app", "code", 95, 2],
  ["Open two more buildings", "settings", "code", 10, 0.5],
  ["Test refunds", "pay", "tests", 45, 0.5],
  ["Pay people back for a broken locker", "pay", "code", 60, 2],
  ["Fix a street name", "app", "words", 1, 0.25, 1],
  ["Get the newer calendar", "app", "update", 4, 0.5, 1],
  ["Shorter codes for couriers", "codes", "code", 12, 1],
  ["Show a photo of your parcel", "app", "code", 130, 2],
  ["Test the parcel list", "app", "tests", 300, 1.5],
  ["Reword the password page", "signin", "words", 6, 0.25, 1],
  ["Join two lists of buildings", "records", "code", 45, 1.5],
  ["Rename a file", "app", "rename", 24, 0.25, 1],
  ["Use the new address for the test site", "settings", "code", 3, 0.25, 1],
  ["Print door codes in larger type", "codes", "looks", 4, 0.25, 1],
  ["Say sorry when a locker is full", "app", "words", 3, 0.25, 1],
  ["Get the newer photo tool", "app", "update", 3, 0.5, 1],
  ["Hide parcels you've picked up", "app", "code", 28, 1],
]);

export const NEXT = month("b", [
  ["Pay people back for a late parcel", "pay", "code", 34, 1, 0, { out: "It paid 90 people back twice, and most won't return the money.", why: "Refunds can be sent once in the app and once by the front desk. Nothing in the change says so." }],
  ["Reword the welcome email", "app", "words", 14, 0.25, 1],
  ["Allow more wrong codes", "settings", "code", 1, 0.25, 1, { out: "A door now allowed 500 wrong codes, up from 5. Somebody guessed their way into 11 lockers.", why: "The change did just what its description said. It takes a person to ask why we'd want it." }],
  ["Test the late fees", "pay", "tests", 90, 0.75],
  ["Call every “user” a “resident”", "app", "rename", 1100, 5],
  ["New price on the pay page", "pay", "words", 1, 0.25, 1, { out: "The page promised 340 people $2 a day. The price you'd agreed was $3.", why: "It only changes one word, and only somebody who knows the price can see that it's wrong." }],
  ["Show the parcel's size", "app", "code", 45, 1],
  ["Let one code open a courier's lockers", "codes", "code", 28, 1, 0, { out: "The code opened lockers in every building, not only the ones on the courier's route.", why: "The code works as written. It doesn't say which buildings a courier should reach." }],
  ["Get the newer map", "app", "update", 5, 0.5, 1],
  ["Rounder buttons", "app", "looks", 60, 0.5, 1],
  ["Start the app faster", "app", "code", 70, 1.5, 0, { small: true, ai: true, out: "It crashed on older phones until you put the old version back that afternoon.", why: "It uses something that older phones don't have." }],
  ["Show pictures from the new locker cameras", "new", "code", 85, 1.5, 1, { out: "Every resident could see the pictures from every building.", why: "You had no cameras last month, so no rule mentions them. It went where everything else goes." }],
  ["Rewrite the page about large parcels", "app", "words", 160, 1],
  ["Join accounts with the same name", "records", "code", 24, 1.5, 0, { out: "It joined strangers who share a name, and you can't tell their parcels apart anymore.", why: "The code joins what it was told to join. Somebody has to know that two residents can share a name." }],
  ["Split a payment between two cards", "pay", "code", 420, 2.5, 0, { out: "160 people paid the delivery fee twice, once on each card.", why: "The fee is meant to be charged once. Nobody had written that down, so the AI reviewer couldn't know." }],
  ["Reset a password by text", "signin", "code", 48, 1.5, 0, { ai: true, out: "The links in the texts never stopped working, and old ones were used to get into accounts.", why: "The link has no end date." }],
  ["Close one building for repairs", "settings", "code", 4, 0.25, 1],
  ["Test the map", "app", "tests", 110, 0.75, 1],
  ["Add a button that calls the depot", "app", "code", 15, 0.75, 0, { small: true, out: "It called the wrong depot until you changed the number the next morning.", why: "The number is a real one. It just isn't yours." }],
  ["Fix the spelling of “receive”", "app", "words", 2, 0.25, 1],
  ["Hide a code after pickup", "codes", "code", 30, 1.5],
  ["Search your old parcels", "app", "code", 120, 2],
  ["Get the newer calendar", "app", "update", 4, 0.5, 1, { small: true, ai: true, out: "Dates came out a day early until you went back to the old version.", why: "The new version counts days from zero." }],
  ["Keep each parcel's history for a year", "records", "code", 40, 1.5],
  ["Test what happens when the power goes out", "app", "tests", 220, 1],
  ["Put the help pages into French", "app", "words", 610, 2.5],
  ["Sign out on every phone", "signin", "code", 75, 1.5],
  ["Show late fees before you pay", "pay", "code", 85, 2],
  ["Rename a folder", "app", "rename", 60, 0.5, 1],
  ["Move the search box", "app", "looks", 25, 0.25, 1],
  ["Remember your last building", "app", "code", 35, 1],
  ["Reword the lost code page", "app", "words", 9, 0.25, 1],
  ["Send codes in large type", "codes", "looks", 5, 0.25, 1],
  ["Show opening hours", "app", "code", 50, 1],
  ["Test signing in", "signin", "tests", 150, 1],
  ["Longer text for the full-locker sign", "app", "words", 4, 0.25, 1],
  ["Share a pickup with your family", "app", "code", 140, 2],
  ["Get the newer photo tool", "app", "update", 3, 0.5, 1],
  ["New picture for an empty list", "app", "looks", 12, 0.25, 1],
  ["Use the new address for emails", "settings", "code", 2, 0.25, 1],
]);

export function sort(changes: Change[], rules: Rules) {
  const lanes: Record<Lane, Change[]> = { checks: [], ai: [], person: [] };
  for (const c of changes) lanes[laneFor(c, rules)].push(c);
  return { lanes, hours: lanes.person.reduce((n, c) => n + c.hours, 0) };
}
/** Whether a flaw reaches customers from the lane it's in. */
export const getsOut = (f: Flaw, lane: Lane) => lane === "checks" || (lane === "ai" && !f.ai);

export type Kindness = "hurt" | "slow" | "sloppy" | "careful" | "light";
export function outcome(rules: Rules) {
  const { lanes, hours } = sort(NEXT, rules);
  const flawed = NEXT.filter((c) => c.flaw);
  const out = flawed.filter((c) => getsOut(c.flaw!, laneFor(c, rules)));
  const bad = out.filter((c) => !c.flaw!.small);
  const small = out.filter((c) => c.flaw!.small);
  const kind: Kindness = bad.length ? "hurt" : hours > HOURS ? "slow" : small.length > 1 ? "sloppy" : rules.rest === "person" ? "careful" : "light";
  const by = (lane: Lane) => flawed.filter((c) => !out.includes(c) && laneFor(c, rules) === lane);
  return { kind, hours, lanes, bad, small, byPerson: by("person"), byAi: by("ai"), fine: lanes.person.filter((c) => !c.flaw).length };
}
