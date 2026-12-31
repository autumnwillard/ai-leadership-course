/** "Move the aquarium" (CAP.1). Three agents plan a move. Choose what runs side by side and what proof each part owes, then spend what's left of the afternoon following animals through the plan. */
export type AnimalId = "jellies" | "rays" | "octopus" | "seahorses" | "eel" | "starfish" | "crabs" | "lobsters";
export type PartId = "list" | "trucks" | "tanks";
/** When a part starts: at once, or after another one has finished. */
export type Start = "now" | "list" | "trucks";
export type Setup = { trucks: "now" | "list"; tanks: Start; sources: Record<PartId, boolean> };

export const PARTS: PartId[] = ["list", "trucks", "tanks"];
/** Minutes, from 2:30 to 6:00. */
export const DAY = 210;
export const WORK = 60;
export const SOURCES = 15;
export const LOOK = 15;
export const REDO: Record<PartId, number> = { list: 60, trucks: 30, tanks: 30 };
/** Places on Monday's truck. */
export const ROOM = 2;
export const START: Setup = { trucks: "now", tanks: "now", sources: { list: false, trucks: false, tanks: false } };

/** `hours`: how long it can wait in a box, or in the wrong water. */
export const ANIMALS: { id: AnimalId; name: string; hours: number }[] = [
  { id: "crabs", name: "Crabs", hours: 48 },
  { id: "rays", name: "Rays", hours: 2 },
  { id: "eel", name: "Eel", hours: 24 },
  { id: "octopus", name: "Octopus", hours: 2 },
  { id: "starfish", name: "Starfish", hours: 24 },
  { id: "jellies", name: "Jellyfish", hours: 1 },
  { id: "lobsters", name: "Lobsters", hours: 48 },
  { id: "seahorses", name: "Seahorses", hours: 3 },
];
export const animalOf = (id: AnimalId) => ANIMALS.find((a) => a.id === id)!;
export const waits = (hours: number) => (hours >= 24 ? (hours === 24 ? "a day" : `${hours / 24} days`) : hours === 1 ? "1 hour" : `${hours} hours`);
export const clock = (min: number) => {
  const m = 14 * 60 + 30 + min;
  return `${Math.floor(m / 60) - 12}:${String(m % 60).padStart(2, "0")}`;
};

export type Span = { from: number; to: number };
export function schedule(s: Setup): { spans: Record<PartId, Span>; end: number; left: number } {
  const span = (part: PartId, from: number): Span => ({ from, to: from + WORK + (s.sources[part] ? SOURCES : 0) });
  const list = span("list", 0);
  const trucks = span("trucks", s.trucks === "now" ? 0 : list.to);
  const tanks = span("tanks", s.tanks === "now" ? 0 : s.tanks === "list" ? list.to : Math.max(list.to, trucks.to));
  const end = Math.max(list.to, trucks.to, tanks.to);
  return { spans: { list, trucks, tanks }, end, left: DAY - end };
}
/** Started before the new list was ready, so it used last month's. */
export const stale = (s: Setup, part: PartId) => part !== "list" && s[part] === "now";

/** What you've done about each animal. */
export type Audit = { looked: AnimalId[]; sent: `${AnimalId}:${PartId}`[]; held: AnimalId[] };
export const NO_AUDIT: Audit = { looked: [], sent: [], held: [] };
export const spent = (a: Audit) => a.looked.length * LOOK + a.sent.reduce((n, x) => n + REDO[x.split(":")[1] as PartId], 0);
export const timeLeft = (s: Setup, a: Audit) => schedule(s).left - spent(a);

export function look(s: Setup, a: Audit, id: AnimalId): Audit {
  return a.looked.includes(id) || timeLeft(s, a) < LOOK ? a : { ...a, looked: [...a.looked, id] };
}
export const canSend = (s: Setup, a: Audit, id: AnimalId, part: PartId) => a.looked.includes(id) && !a.held.includes(id) && !a.sent.includes(`${id}:${part}`) && timeLeft(s, a) >= REDO[part];
export const send = (s: Setup, a: Audit, id: AnimalId, part: PartId): Audit => (canSend(s, a, id, part) ? { ...a, sent: [...a.sent, `${id}:${part}`] } : a);
export function hold(a: Audit, id: AnimalId): Audit {
  if (a.held.includes(id)) return { ...a, held: a.held.filter((x) => x !== id) };
  return a.looked.includes(id) && a.held.length < ROOM ? { ...a, held: [...a.held, id] } : a;
}

export type Ticket = { says: string; source: string };
const t = (says: string, source: string): Ticket => ({ says, source });

/** What each of the three parts says about an animal now. */
export function tickets(s: Setup, a: Audit, id: AnimalId): Record<PartId, Ticket> {
  const sent = (part: PartId) => a.sent.includes(`${id}:${part}`);
  const old = (part: PartId) => stale(s, part) && !sent(part);
  const from = (part: PartId) => (old(part) ? "Last month's list" : "Today's list");
  switch (id) {
    case "jellies": {
      const ok = sent("list");
      const note = "Keeper's note: “The new jellyfish need 14 degrees. The old ones, at 24, left last week.”";
      return ok
        ? { list: t("6 jellyfish, 14 degrees", note), trucks: t("Cold truck, arrives 10:00", "Today's list, corrected"), tanks: t("Tank 1, 14 degrees, ready at 9:00", "Today's list, corrected") }
        : { list: t("6 jellyfish, 24 degrees", note), trucks: t("Warm truck, arrives 11:00", from("trucks")), tanks: t("Tank 1, 24 degrees, ready at 9:00", from("tanks")) };
    }
    case "rays": {
      const early = s.tanks === "trucks" || sent("tanks");
      return {
        list: t("3 rays, 24 degrees", "Keeper's note: “Three rays, 24 degrees.”"),
        trucks: sent("trucks") ? t("Warm truck, second trip, arrives 3:30", "Driver's times") : t("Warm truck, arrives 11:00", "Driver's times"),
        tanks: early ? t("Tank 2, 24 degrees, ready at 10:30", "Plumber's plan, in the order that the trucks arrive") : t("Tank 2, 24 degrees, ready at 3:00", "Plumber's plan"),
      };
    }
    case "octopus":
      return {
        list: t("1 octopus, 14 degrees, a box of its own", "Keeper's note: “New here since Tuesday. Keep it away from the crabs, or it will eat them.”"),
        trucks: old("trucks") ? t("Not on this plan", from("trucks")) : t("Cold truck, box of its own, arrives 10:00", from("trucks")),
        tanks: old("tanks") ? t("Not on this plan", from("tanks")) : t("Tank 5, 14 degrees, locked lid, ready at 9:30", from("tanks")),
      };
    case "seahorses":
      return {
        list: t("2 seahorses and 40 young, two boxes, 24 degrees", "Keeper's note: “The babies came on Sunday! They need their own box.”"),
        trucks: old("trucks") ? t("Warm truck, one box for 2 seahorses, arrives 11:00", from("trucks")) : t("Warm truck, two boxes, arrives 11:00", from("trucks")),
        tanks: t("Tank 3, 24 degrees, ready at 9:30", from("tanks")),
      };
    case "eel":
      return {
        list: t("1 eel, 24 degrees, climbs out of anything open", "Keeper's note: “Lid! It climbs.”"),
        trucks: t("Warm truck, closed box, arrives 11:00", from("trucks")),
        tanks: sent("tanks") ? t("Tank 6, 24 degrees, with a lid, ready at 9:30", "Builder's plan") : t("Tank 6, 24 degrees, open top, ready at 9:30", "Builder's plan"),
      };
    case "crabs":
      return { list: t("12 crabs, 14 degrees", "Keeper's note: “A dozen crabs, 14 degrees.”"), trucks: t("Cold truck, 2 boxes, arrives 10:00", from("trucks")), tanks: t("Tank 7 (it was Tank 4 on the first floor plan), 14 degrees, ready at 9:30", "Builder's plan") };
    case "lobsters":
      return { list: t("2 lobsters, 14 degrees, they fight", "Keeper's note: “Keep those two apart.”"), trucks: t("Cold truck, 2 boxes, arrives 10:00", from("trucks")), tanks: t("Tank 8, 14 degrees, with a wall across the middle, ready at 9:30", "Builder's plan") };
    case "starfish":
      return { list: t("30 starfish, 14 degrees", "Keeper's note: “About 30 starfish, 14 degrees.”"), trucks: t("Cold truck, 1 box, arrives 10:00", from("trucks")), tanks: t("Tank 4, 14 degrees, ready at 9:30", "Builder's plan") };
  }
}

/** What an agent answers when you send its part back. */
export function answer(s: Setup, a: Audit, id: AnimalId, part: PartId): string {
  const before: Audit = { ...a, sent: a.sent.filter((x) => x !== `${id}:${part}`) };
  const was = tickets(s, before, id), now = tickets(s, a, id);
  if (was[part].says !== now[part].says) {
    if (part === "list") return "“You're right, I used the number for the old ones.” The truck and the tank have been changed to match.";
    return "“You're right. I've changed it.”";
  }
  if (part === "list") return "“I've read the keeper's note again. The list is right.” Nothing changed.";
  if (id === "jellies") return "“The list says 24 degrees, and my part fits the list.” Nothing changed.";
  return "“I've checked it again. It's right.” Nothing changed.";
}

export type Fate = "fine" | "monday" | "loose" | "trouble";
export function fate(s: Setup, a: Audit, id: AnimalId): Fate {
  if (a.held.includes(id)) return "monday";
  const now = tickets(s, a, id);
  if (id === "jellies") return a.sent.includes("jellies:list") ? "fine" : "trouble";
  if (id === "rays") return now.trucks.says.includes("11:00") && now.tanks.says.includes("3:00") ? "trouble" : "fine";
  if (id === "octopus") return [now.trucks, now.tanks].some((x) => x.says === "Not on this plan") ? "trouble" : "fine";
  if (id === "seahorses") return now.trucks.says.includes("one box") ? "trouble" : "fine";
  if (id === "eel") return now.tanks.says.includes("open top") ? "loose" : "fine";
  return "fine";
}

/** What happened on Saturday, for everybody who didn't simply arrive. */
export function story(s: Setup, a: Audit, id: AnimalId): string {
  const f = fate(s, a, id);
  if (f === "fine") return "";
  if (f === "monday") return "Stayed at the old building until Monday.";
  const now = tickets(s, a, id);
  if (id === "eel") return "Its tank had no lid. On Sunday, somebody found it behind the gift shop, alive and annoyed.";
  if (id === "jellies") return `The water was 24 degrees, and they needed 14. The truck and the tank both matched the list, and the list was wrong.${s.sources.list ? " The keeper's note was next to it." : " Nothing showed you where the 24 came from."}`;
  if (id === "rays") return "They arrived at 11:00, and their tank was ready at 3:00. They can wait two hours. Each part of the plan was right about its own time.";
  if (id === "seahorses") return "There was one box for 42 seahorses, because the truck plan used last month's list. The babies were born on Sunday.";
  return now.trucks.says === "Not on this plan"
    ? "No truck came for it. It arrived on Tuesday, after last month's list was made."
    : "It got there, and no tank was ready. It arrived on Tuesday, after last month's list was made.";
}

export type End = { kind: "late" | "trouble" | "none" | "one" | "two"; good: boolean; title: string; text: string; cost: string };
const NUMBER = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
export function saturday(s: Setup, a: Audit): End {
  if (schedule(s).left < 0)
    return { kind: "late", good: false, title: "The plan wasn't ready at 6:00", text: "The drivers waited, and then went home. You had every part done in order, with proof for all of it, and that takes longer than the afternoon.", cost: "Ask which part the others build on. Its mistakes end up everywhere, so that's where proof is worth the time." };
  const fates = ANIMALS.map((x) => ({ id: x.id, f: fate(s, a, x.id) }));
  const bad = fates.filter((x) => x.f === "trouble").length;
  const loose = fates.some((x) => x.f === "loose");
  const unseen = ANIMALS.length - a.looked.length;
  if (bad)
    return {
      kind: "trouble", good: false,
      title: `${NUMBER[bad]} of the eight ${bad === 1 ? "was" : "were"} in trouble on Saturday`,
      text: "The keepers got everybody through it, but it was close. All three agents had said that everything was checked.",
      cost: a.looked.length === 0 ? "You didn't follow any of the animals through the plan. Start with the ones that can't wait long."
        : !s.sources.list && fate(s, a, "jellies") === "trouble" && a.looked.includes("jellies") ? "You looked at the jellyfish, and all three parts agreed. They agreed because two of them had copied the first. Ask the list to show where each line came from."
        : stale(s, "trucks") || stale(s, "tanks") ? "A part that started before the list was finished had to use last month's. That saves an hour, and gives you more to put right."
        : "Look first at the animals that can't wait long, and compare the three parts with each other. If you can't fix something in time, it can stay until Monday.",
    };
  const n = a.held.length;
  const cost = [
    n ? `Monday's truck costs $400, and a keeper worked all weekend for the ${n === 1 ? "one" : "two"} that stayed.` : "",
    loose ? "The eel got out." : "",
    unseen ? `You never looked at ${NUMBER[unseen].toLowerCase()} of the eight${unseen > 5 ? ", so you were lucky as well" : ""}.` : "",
    stale(s, "trucks") || stale(s, "tanks") ? `You spent ${spent(a)} minutes of your own on it, much of that on mistakes from last month's list.` : `You spent ${spent(a)} minutes of your own on it.`,
  ].filter(Boolean).join(" ");
  return {
    kind: n === 0 ? "none" : n === 1 ? "one" : "two", good: true,
    title: n === 0 ? "All eight moved on Saturday" : n === 1 ? "Seven moved on Saturday, and one on Monday" : "Six moved on Saturday, and two on Monday",
    text: "Nobody was in danger, because you found what the reports didn't say.",
    cost,
  };
}

/** What the agents tell you when they've finished. */
export function report(s: Setup, part: PartId): string {
  if (part === "list") return "All 8 kinds of animal are on the list. Everything checked.";
  const n = stale(s, part) ? 7 : 8;
  return part === "trucks" ? `All ${n} kinds have a truck. Everything checked.` : `All ${n} kinds have a tank. Everything checked.`;
}
