/** "Get five changes to Friday" (P1.2). Time is in quarter hours, so everything stays a whole number. */
export type Lane = 1 | 2 | 3;
export type PartId = "typo" | "filter" | "notes" | "move" | "color" | "link" | "trial";
/**
 * undone: customers saw it, and somebody took it back. stuck: no flag, so nobody can switch it off.
 * lasting: taking it back doesn't undo the harm. held: it gets approval, tests and a staged release. waits: held for no good reason.
 */
export type State = "undone" | "stuck" | "lasting" | "held" | "waits";
export type Outcome = { state: State; text: string };

export const COST: Record<Lane, number> = { 1: 1, 2: 4, 3: 8 };
export const DAY = 32;

type Part = { name: string; /** The least strict lane that's safe. */ lane: Lane; then: Record<Lane, Outcome> };
export const PARTS: Record<PartId, Part> = {
  typo: {
    name: "Fix a spelling mistake on the sign-up page",
    lane: 1,
    then: {
      1: { state: "undone", text: "The fix has a new spelling mistake in it. Somebody corrects it on Tuesday, and that's the worst that could happen." },
      2: { state: "undone", text: "The fix has a new spelling mistake in it, and somebody corrects it. Lane 1 would have been enough." },
      3: { state: "waits", text: "New customers see the old mistake all week. The fix only needed a quick read." },
    },
  },
  filter: {
    name: "Add a filter that shows only today's appointments",
    lane: 2,
    then: {
      1: { state: "stuck", text: "The filter hides any appointment booked that morning, and nobody had tried it. There's no flag, so clinics miss patients until engineers release a fix on Thursday." },
      2: { state: "undone", text: "The filter hides any appointment booked that morning. A receptionist reports it, somebody switches the flag off, and the full list is back in minutes." },
      3: { state: "held", text: "It waits for an approval and tests that it doesn't need. That's safe, but it could have gone out this week behind a flag." },
    },
  },
  notes: {
    name: "Let receptionists see the notes that doctors write about patients",
    lane: 3,
    then: {
      1: { state: "lasting", text: "Receptionists can open every note, even the ones doctors marked private. You can change the code back, but some of those notes have already been read." },
      2: { state: "lasting", text: "Receptionists can open every note, even the ones doctors marked private. Somebody switches it off, but some of those notes have already been read." },
      3: { state: "held", text: "Whoever is responsible for patient privacy decides first, and then an engineer builds it. It may be a tiny change, but it decides who can see health records." },
    },
  },
  move: {
    name: "Move the “New booking” button to the top of the screen",
    lane: 2,
    then: {
      1: { state: "stuck", text: "On a phone, the button now covers the first appointment of the day. There's no flag, so clinics have to work around it until engineers release a fix on Thursday." },
      2: { state: "undone", text: "On a phone, the button now covers the first appointment of the day. Somebody switches the flag off, and the old screen is back in minutes." },
      3: { state: "held", text: "It waits for an approval and tests that it doesn't need. That's safe, but it could have gone out this week behind a flag." },
    },
  },
  color: {
    name: "Change the button's color",
    lane: 1,
    then: {
      1: { state: "undone", text: "The new color is hard to read, so somebody changes it back." },
      2: { state: "undone", text: "The new color is hard to read, so somebody switches it off. One flag could have covered the move and the color together." },
      3: { state: "held", text: "It waits for an approval and tests that it doesn't need. That's safe, but it's a lot of care for a color." },
    },
  },
  link: {
    name: "Correct a broken link on the billing page",
    lane: 1,
    then: {
      1: { state: "undone", text: "The link opens the wrong help page until somebody corrects it on Tuesday. It's on the billing page, but it can't charge anybody." },
      2: { state: "undone", text: "The link opens the wrong help page until somebody corrects it. Lane 1 would have been enough." },
      3: { state: "waits", text: "Customers keep clicking a broken link all week. The fix only needed a quick read." },
    },
  },
  trial: {
    name: "Shorten Larkspur's free trial from 30 days to 14",
    lane: 3,
    then: {
      1: { state: "lasting", text: "Clinics that were promised 30 days are charged on day 15. Changing the code back stops new charges, but those clinics have already paid." },
      2: { state: "lasting", text: "Clinics that were promised 30 days are charged on day 15. Switching the flag off stops new charges, but those clinics have already paid." },
      3: { state: "held", text: "Finance has to approve it. Then an engineer tests it on clinics that are already in a trial, and it goes to a few new clinics first. A mistake here takes money from people." },
    },
  },
};

export const PRS: PartId[][] = [["typo"], ["filter"], ["notes"], ["move", "color"], ["link", "trial"]];
/** One thing to review: a pull request, or half of one that was cut in two. */
export type Unit = { id: string; parts: PartId[] };
export type Lanes = Record<string, Lane | undefined>;

const unit = (parts: PartId[]): Unit => ({ id: parts.join("+"), parts });
export const unitsOf = (pr: PartId[], cut: boolean): Unit[] => (cut ? pr.map((p) => unit([p])) : [unit(pr)]);
export const allUnits = (cuts: number[]) => PRS.flatMap((pr, i) => unitsOf(pr, cuts.includes(i)));

const WORST: State[] = ["lasting", "stuck", "waits", "held", "undone"];
/** The riskiest part decides what happens to the whole pull request. */
export function outcome(u: Unit, lane: Lane): Outcome {
  if (u.id === "link+trial" && lane === 3)
    return { state: "waits", text: "The shorter trial should wait for approval and tests. But the link is in the same pull request, so customers keep clicking a broken link all week." };
  return u.parts.map((p) => PARTS[p].then[lane]).sort((a, b) => WORST.indexOf(a.state) - WORST.indexOf(b.state))[0];
}

export const timeFor = (units: Unit[], lanes: Lanes) => units.reduce((n, u) => n + (lanes[u.id] ? COST[lanes[u.id]!] : 0), 0);

/** 5 quarters: "1¼ hours". */
export function hours(q: number) {
  const n = `${Math.floor(q / 4) || (q % 4 ? "" : "0")}${["", "¼", "½", "¾"][q % 4]}`;
  return `${n} ${q > 0 && q <= 4 ? "hour" : "hours"}`;
}

export function week(units: Unit[], lanes: Lanes) {
  const count = (...s: State[]) => units.filter((u) => s.includes(outcome(u, lanes[u.id]!).state)).length;
  const lasting = count("lasting");
  const stuck = count("stuck");
  const waits = count("waits");
  const time = timeFor(units, lanes);
  return { lasting, stuck, waits, time, stricter: units.some((u) => lanes[u.id]! > Math.max(...u.parts.map((p) => PARTS[p].lane))), win: !lasting && !stuck && !waits && time <= DAY };
}
