// "Which version would you take further?" (P3.4). Three working versions of a clinic's day screen.
// The screens in versions-screens.tsx are drawn from this data, so what you see is what goes wrong on Monday.

export type VersionId = "timeline" | "list" | "next";
export type SituationId = "quiet" | "packed" | "empty" | "failed" | "phone";
/** The four moments of Monday morning. A change that solves a moment has the same id. */
export type MomentId = "fail" | "names" | "gap" | "phone";
export type AddId = "summary" | "popups" | "colors";
export type ChangeId = MomentId | AddId;

export const LOOKS = 5;
export const ROOM = 2;

/* ---- The day ---- */
export const PHYSIOS = ["Bea", "Carl", "Ivy"] as const;
export type Physio = (typeof PHYSIOS)[number];
export type Appt = { id: string; at: number; who: string; with: Physio; type: "Follow-up" | "First visit" | "Massage"; long?: boolean; ref: string };
const h = (hours: number, minutes = 0) => hours * 60 + minutes;
/** Start times. There's a lunch break between the fifth and the sixth. */
export const SLOTS = [h(8, 30), h(9, 15), h(10), h(10, 45), h(11, 30), h(13), h(13, 45), h(14, 30), h(15, 15)];
export const LENGTH = 45;
const TYPES = ["Follow-up", "First visit", "Follow-up", "Massage"] as const;

function day(rows: [at: number, physio: Physio, who: string, long?: boolean][]): Appt[] {
  return rows.map(([at, physio, who, long], i) => ({ id: `${physio}-${at}`, at, who, with: physio, type: TYPES[i % 4], long, ref: `LK-${48213 + i * 7}` }));
}
export const QUIET = day([
  [h(9, 15), "Bea", "Cole, Mia"],
  [h(10), "Carl", "Ray, Tom"],
  [h(10, 45), "Ivy", "Park, Lee", true],
  [h(13), "Bea", "Lim, Jo", true],
  [h(13, 45), "Ivy", "Moss, Eve"],
  [h(14, 30), "Carl", "Bell, Ada"],
]);
export const PACKED = day([
  [h(8, 30), "Bea", "Achterberg, Rosalind"],
  [h(8, 30), "Carl", "Vanterpool-Ashe, Theodora"],
  [h(8, 30), "Ivy", "Fontaine-Ruiz, Marguerite"],
  [h(9, 15), "Bea", "Featherstone-Hughes, Alexandra"],
  [h(9, 15), "Carl", "Oyelaran-Scott, Bartholomew", true],
  [h(9, 15), "Ivy", "Castellanos, Wilhelmina"],
  [h(10), "Bea", "Featherstone-Hughes, Alexander"],
  [h(10), "Ivy", "Abernathy-Cole, Maximilian"],
  [h(10, 45), "Bea", "Lim, Jo"],
  [h(10, 45), "Carl", "Villanueva-Marsh, Concepción"],
  [h(10, 45), "Ivy", "Nakamura-Boyle, Frederick"],
  [h(11, 30), "Bea", "Lindqvist-Obi, Seraphina"],
  [h(11, 30), "Carl", "Santibáñez, Guillermo"],
  [h(13), "Bea", "Thistlethwaite, Evangeline", true],
  [h(13), "Carl", "Ray, Tom"],
  [h(13), "Ivy", "Brandenburg-Lowe, Anastasia"],
  [h(13, 45), "Carl", "Okafor-Blythe, Montgomery"],
  [h(13, 45), "Ivy", "Rutherford-Asante, Penelope"],
  [h(14, 30), "Bea", "Hathersage, Cornelius"],
  [h(14, 30), "Carl", "Calloway, Ines"],
  [h(15, 15), "Bea", "Marchetti-Dunn, Josephine"],
  [h(15, 15), "Ivy", "Winterbourne, Leopold"],
]);
/** The booking that never reached Outlook, and the person at the desk on the packed day. */
export const LOST = PACKED.find((a) => a.who === "Calloway, Ines")!;
export const AT_DESK = PACKED.find((a) => a.who === "Featherstone-Hughes, Alexander")!;

export const endOf = (a: Appt) => a.at + LENGTH * (a.long ? 2 : 1);
export const clock = (m: number) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")}`;
/** Times when a physio has nobody, from `now` on. */
export function freeTimes(appts: Appt[], now: number) {
  return SLOTS.filter((s) => s >= now).flatMap((at) =>
    PHYSIOS.filter((p) => !appts.some((a) => a.with === p && a.at <= at && endOf(a) > at)).map((p) => ({ at, with: p })),
  );
}

/* ---- What you can look at ---- */
export const VERSIONS: Record<VersionId, { name: string; the: string; idea: string }> = {
  timeline: { name: "Timeline", the: "the Timeline", idea: "The whole day as blocks, with a column for each physio" },
  list: { name: "List", the: "the List", idea: "Every appointment in order, one line each" },
  next: { name: "Up next", the: "Up next", idea: "One big card with the next patient" },
};
export const VERSION_IDS = Object.keys(VERSIONS) as VersionId[];

export type View = { appts: Appt[]; now: number; fail?: boolean; phone?: boolean };
export const SITUATIONS: Record<SituationId, View & { name: string; short: string; try: string }> = {
  quiet: { name: "a quiet day", short: "Quiet", appts: QUIET, now: h(8, 50), try: "This is the day the agent used in its demo. Everything fits." },
  packed: { name: "a packed day", short: "Packed", appts: PACKED, now: h(9, 5), try: "It's 9:05. Alexander Featherstone-Hughes is at the desk, early for a session at 10:00. Try to check them in." },
  empty: { name: "nothing booked", short: "Empty", appts: [], now: h(8, 50), try: "It's a clinic's first morning with Larkspur. Can you tell if there are no bookings yet, or if the screen is broken?" },
  failed: { name: "a booking that failed", short: "Failed", appts: PACKED, now: h(8, 20), fail: true, try: "One of today's bookings wasn't copied to Outlook, where the physios look. Which one is it, and what would you do about it?" },
  phone: { name: "on a phone", short: "Phone", appts: PACKED, now: h(11, 20), phone: true, try: "It's 11:20, and you're walking to the treatment rooms with your phone. Who has to be called in at 11:30?" },
};
export const SITUATION_IDS = Object.keys(SITUATIONS) as SituationId[];

/* ---- What you can change ---- */
const TOP = "Put a booking that isn't in Outlook at the top, in words, with a button to try again";
const ADDS: Record<AddId, string> = {
  summary: "Add an AI summary of the day at the top",
  popups: "Add a pop-up whenever something changes",
  colors: "Let everyone choose their own colors",
};
export const CHANGES: Record<VersionId, { id: ChangeId; text: string }[]> = {
  timeline: [
    { id: "summary", text: ADDS.summary },
    { id: "names", text: "Make the blocks tall enough for the whole name" },
    { id: "popups", text: ADDS.popups },
    { id: "fail", text: TOP },
    { id: "colors", text: ADDS.colors },
    { id: "phone", text: "On a phone, show the day as a list" },
  ],
  list: [
    { id: "popups", text: ADDS.popups },
    { id: "gap", text: "Add a line for each free time" },
    { id: "phone", text: "Take out the booking numbers and everyone who's finished" },
    { id: "summary", text: ADDS.summary },
    { id: "fail", text: TOP },
    { id: "colors", text: ADDS.colors },
  ],
  next: [
    { id: "phone", text: "Take out the timer that moves the card on by itself" },
    { id: "summary", text: ADDS.summary },
    { id: "gap", text: "Add a line with today's free times" },
    { id: "colors", text: ADDS.colors },
    { id: "names", text: "Show the whole day under the next patient" },
    { id: "popups", text: ADDS.popups },
  ],
};

/* ---- Monday morning ---- */
export type Grade = "good" | "slow" | "bad";
export const MOMENTS: { id: MomentId; view: View; title: string }[] = [
  { id: "fail", view: { appts: PACKED, now: h(8, 20), fail: true }, title: "A booking didn't reach Outlook" },
  { id: "names", view: { appts: PACKED, now: h(9, 5) }, title: "Alexander arrives early" },
  { id: "gap", view: { appts: PACKED, now: h(10, 20) }, title: "Somebody phones with a bad back" },
  { id: "phone", view: { appts: PACKED, now: h(11, 20), phone: true }, title: "Esme goes to call in the 11:30s" },
];

const CARL = "Carl's Outlook says the afternoon is free from 2:30, so Carl goes home just as Ines Calloway walks in.";
const WRONG = "Bea calls Alexander in at 9:15 and starts on the wrong exercises.";
const TOLD = "The first thing on the screen is a box about Ines Calloway's 2:30, which isn't in Carl's Outlook. Esme presses Try again, and Carl has the booking before anyone arrives.";
const BOTH = "Esme calls in both patients on time.";
const CLOSED = `A pop-up says that a booking wasn't copied. It's one of six that have come up since Esme sat down, and Esme closes it with the rest. ${CARL}`;
type Event = { was: Grade; text: string; fixed?: string; cost?: string };

const MONDAY: Record<VersionId, Record<MomentId, Event>> = {
  timeline: {
    fail: { was: "bad", text: `The only sign is a red dot on one of 22 blocks, and nothing says what it means. Esme doesn't notice it. ${CARL}`, fixed: TOLD },
    names: {
      was: "bad",
      text: `Two blocks in Bea's column start with "Featherstone" and are then cut off. Esme picks the first and checks in Alexandra. ${WRONG}`,
      fixed: "Both names fit on the screen. Esme sees that Alexander is the one at 10:00, and checks in the right person.",
    },
    gap: { was: "good", text: "They want to come in before noon. Esme sees the empty space in Ivy's column at 11:30 at a glance, and offers it." },
    phone: {
      was: "bad",
      text: "Only Bea's column fits on the phone. Esme calls in Bea's patient and doesn't see that Carl has one too. Guillermo Santibáñez is still in the waiting room at ten to twelve.",
      fixed: `On the phone, the day is a list that starts with the next patients. ${BOTH}`,
    },
  },
  list: {
    fail: { was: "bad", text: `The line for 2:30 says "Sync error 409", but it's far below the part of the list that fits on the screen. Esme never scrolls that far. ${CARL}`, fixed: TOLD },
    names: { was: "good", text: "Every name is there in full. Esme sees that Alexander is the one at 10:00, and checks in the right person." },
    gap: {
      was: "slow",
      text: "They want to come in before noon. The list only shows who's booked, so Esme has to compare three physios line by line. The caller waits for more than a minute, and then Esme finds 11:30 with Ivy.",
      fixed: 'They want to come in before noon. The list has a line that says "Free, with Ivy" at 11:30, and Esme offers it straight away.',
      cost: "finding a free time is slow, so callers have to wait",
    },
    phone: {
      was: "slow",
      text: `The list starts at 8:30, so Esme has to scroll past 11 people to get to the next ones. The names are clear when Esme gets there. ${BOTH}`,
      fixed: `Everyone who's finished has gone from the list, so the next patients are near the top. ${BOTH}`,
      cost: "on a phone, Esme has to scroll past the whole morning to find the next patient",
    },
  },
  next: {
    fail: { was: "good", text: TOLD },
    names: {
      was: "bad",
      text: `The card says "Featherstone-Hughes", and there's no way to see who's coming later. Esme checks that person in, but the card was for Alexandra. ${WRONG}`,
      fixed: "The whole day is under the card. Esme finds Alexander at 10:00, and checks in the right person.",
    },
    gap: {
      was: "slow",
      text: "They want to come in before noon. Nothing on the screen says who's free. Esme promises to call back, and it takes ten minutes to work out that Ivy could see them at 11:30.",
      fixed: "They want to come in before noon. The first free time on the screen is 11:30 with Ivy, and Esme offers it straight away.",
      cost: "it doesn't say who's free, so Esme has to call people back",
    },
    phone: {
      was: "slow",
      text: "Just as Esme goes to press Check in, the card moves on to the next patient by itself, so the wrong person gets checked in. Esme notices, and it takes a minute to put right.",
      fixed: `The card stays where it is until Esme has checked that patient in. ${BOTH}`,
      cost: "the card sometimes moves on while Esme is using it, and then the wrong person gets checked in",
    },
  },
};

/** What an extra does to Monday morning. */
export const EXTRA: Record<AddId, string> = {
  summary: 'The AI summary says "A busy but smooth Monday". It takes up the top of the screen and says nothing about the booking that failed.',
  popups: "There were nine pop-ups before nine o'clock, mostly to say that somebody had arrived. By the end of the morning, Esme closes each one without reading it.",
  colors: "Esme changes the color once, and it makes no difference to the morning's work.",
};
export const isAdd = (c: ChangeId): c is AddId => c in ADDS;

export type Result = { id: MomentId; grade: Grade; text: string; cost?: string };
export function monday(v: VersionId, changes: ChangeId[]): Result[] {
  return MOMENTS.map(({ id }) => {
    const e = MONDAY[v][id];
    const fixed = e.fixed && changes.includes(id);
    if (id === "fail" && e.was === "bad" && !fixed && changes.includes("popups")) return { id, grade: "bad", text: CLOSED };
    return { id, grade: fixed ? "good" : e.was, text: fixed ? e.fixed! : e.text, cost: fixed ? undefined : e.cost };
  });
}

export type Ending = { won: boolean; tone: "teal" | "amber" | "red"; title: string; text: string };
export function ending(v: VersionId, changes: ChangeId[]): Ending {
  const results = monday(v, changes);
  const bad = results.filter((r) => r.grade === "bad").length;
  const slow = results.filter((r) => r.grade === "slow");
  const real = changes.filter((c) => !isAdd(c)).length;
  const name = VERSIONS[v].the.replace("the", "The");
  if (v === "timeline" && real === ROOM)
    return {
      won: false,
      tone: "red",
      title: "The Timeline needed three changes, and there was time for two.",
      text: "It's a good idea, and nothing else shows a free time as quickly. But each of its three problems can leave a patient waiting or get the wrong person treated, so fixing two isn't enough. You could ask for more time, or start from another version and add its free times to that.",
    };
  if (bad)
    return {
      won: false,
      tone: "red",
      title: `${name} isn't ready for customers.`,
      text: `Esme can live with a screen that's a bit slow. ${bad === 1 ? "But one thing went wrong this morning that affected a patient" : `But ${bad === 2 ? "two" : "three"} things went wrong this morning that affected patients`}, and you didn't change what caused it.`,
    };
  if (slow.length > 1)
    return {
      won: false,
      tone: "amber",
      title: "It works, but you could have done more with the time.",
      text: `You fixed the problem that mattered most, so no patient was affected. But ${slow.map((s) => s.cost).join(", and ")}. There was time for one more useful change.`,
    };
  return {
    won: true,
    tone: "teal",
    title: `${name} is good enough to try with more clinics.`,
    text: `You fixed the problem that would have hurt a patient, and one that slowed Esme down. It still has a cost: ${slow[0].cost}. That can wait for the next round, as long as you write it down.`,
  };
}
export const wins = (v: VersionId, changes: ChangeId[]) => ending(v, changes).won;
