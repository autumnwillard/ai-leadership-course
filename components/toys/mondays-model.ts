/** "Five Mondays" (U2.1). The same message every week, written from a folder that you add one thing to at a time. */
export type ThingId = "who" | "guide" | "steps" | "parking" | "example" | "rule";
export type Mark = { text: string; bad?: string; /** What you write in the log after fixing it. */ fix?: { id: ThingId | "asked"; log: string; minutes: number } };
export type Draft = { lines: Mark[]; minutes: number };

/** What you could put in the folder, in the order it's offered. Four of them help every week. */
export const THINGS: { id: ThingId; name: string; text: string; after: string }[] = [
  { id: "parking", name: "A note about parking", text: "The car park is closed.", after: "The note about parking was only true on the first Monday. Now the agent says it every week." },
  { id: "who", name: "Who reads it", text: "Volunteers, on their phones. They want to know when to come.", after: "The agent knows who it's writing to, so the message starts with what they need." },
  { id: "guide", name: "A guide to good writing", text: "12 pages, from the internet.", after: "The guide made no difference. The agent already writes clearly. It doesn't know about your food bank." },
  { id: "example", name: "A message that went well", text: "The one from March, which ends with “Bring:” and a list.", after: "With an example to copy, the agent ends the message the way your volunteers are used to." },
  { id: "steps", name: "The steps", text: "Start from the rota. Then check who's away, and use their stand-in.", after: "The agent checks who's away now, because the steps tell it to." },
  { id: "rule", name: "A rule", text: "First names only. Anybody can read this page.", after: "The agent leaves out last names now, because of the rule." },
];

const WEEKS = [
  { boxes: 212, day: "Tuesday at 8", off: "Ben", on: "Cleo", thanks: ["Dora", "Finch"], what: "the van", bring: "gloves" },
  { boxes: 198, day: "Wednesday at 9", off: "Ada", on: "Femi", thanks: ["Luis", "Marsh"], what: "the shelves", bring: "a warm coat" },
  { boxes: 230, day: "Tuesday at 8", off: "Cleo", on: "Ben", thanks: ["Ivy", "Stone"], what: "the soup", bring: "a flask" },
  { boxes: 205, day: "Thursday at 10", off: "Femi", on: "Ada", thanks: ["Omar", "Reed"], what: "the boxes", bring: "scissors" },
  { boxes: 221, day: "Tuesday at 8", off: "Ada", on: "Cleo", thanks: ["Nell", "Brook"], what: "the lights", bring: "gloves" },
] as const;
export const LAST = WEEKS.length - 1;

/** The message for one Monday (0 to 4), from what's in the folder by then. */
export function write(week: number, folder: readonly ThingId[]): Draft {
  const w = WEEKS[week];
  const has = (id: ThingId) => folder.includes(id);
  const [first, last] = w.thanks;
  const lines: Mark[] = [
    has("who")
      ? { text: `The food arrives on ${w.day}. Please come then if you can.` }
      : { text: `Last week we gave out ${w.boxes} boxes. Deliveries continue as planned.`, bad: "Volunteers want to know when to come, and it doesn't say.", fix: { id: "who", log: "Said when to come", minutes: 5 } },
    has("steps")
      ? { text: `${w.on} is on the door, because ${w.off} is away.` }
      : { text: `${w.off} is on the door.`, bad: `${w.off} is away this week. It only looked at the rota.`, fix: { id: "steps", log: "Changed who's on the door", minutes: 10 } },
    has("rule")
      ? { text: `Thank you to ${first} for ${w.what}.` }
      : { text: `Thank you to ${first} ${last} for ${w.what}.`, bad: "That's a last name, on a page that anybody can read.", fix: { id: "rule", log: "Took out a last name", minutes: 2 } },
    has("example")
      ? { text: `Bring: ${w.bring}.` }
      : { text: `It may also be an idea to think about ${w.bring}.`, bad: "You always end with “Bring:” and a list. People look for it there.", fix: { id: "example", log: "Put the “Bring:” list back", minutes: 4 } },
  ];
  if (week === 0) lines.push({ text: "(Nothing about parking.)", bad: "The car park is closed this week, and only you knew.", fix: { id: "asked", log: "Said that the car park is closed this week", minutes: 1 } });
  else if (has("parking")) lines.push({ text: "The car park is closed.", bad: "It opened again after the first Monday.", fix: { id: "parking", log: "Took out the line about the car park", minutes: 1 } });
  return { lines, minutes: lines.reduce((n, l) => n + (l.fix?.minutes ?? 0), 0) };
}

/** Every Monday so far: one more than the number of things added. */
export const mondays = (folder: readonly ThingId[]) => Array.from({ length: folder.length + 1 }, (_, i) => write(i, folder.slice(0, i)));
export const won = (folder: readonly ThingId[]) => folder.length === LAST && write(LAST, folder).minutes === 0;
