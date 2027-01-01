/** "How many smoke alarms do you need?" (U1.2). The same thirteen messages, counted the way the request says. */
export type Unit = "messages" | "apartments" | "alarms";
export type Scope = "any" | "smoke" | "broken";
export type Unclear = "silent" | "judge" | "ask";
export type Proof = "number" | "double" | "show";
/** Whether you pass on what only you know: you've already replaced two of the alarms. */
export type Known = "silent" | "vague" | "told";
export type Request = { unit: Unit; scope: Scope; unclear: Unclear; known: Known; proof: Proof };

export const FIRST_TRY: Request = { unit: "messages", scope: "any", unclear: "silent", known: "silent", proof: "number" };

type Kind = "broken" | "unclear" | "fixed" | "other";
export type Message = { id: number; apt: number; day: string; kind: Kind; /** It has the word "alarm" in it. */ word: boolean; rooms?: string[]; text: string };

export const MESSAGES: Message[] = [
  { id: 1, apt: 1, day: "Mon", kind: "broken", word: true, text: "The smoke alarm in our hall is dead. I pressed the test button and nothing happened." },
  { id: 2, apt: 8, day: "Mon", kind: "other", word: true, text: "The burglar alarm by our front door goes off whenever it's windy." },
  { id: 3, apt: 4, day: "Mon", kind: "broken", word: true, text: "Our smoke alarm doesn't work, even with a new battery." },
  { id: 4, apt: 6, day: "Tue", kind: "fixed", word: true, text: "The smoke alarm stopped working, but I put in a new battery and it's fine now. Thanks!" },
  { id: 5, apt: 3, day: "Tue", kind: "broken", word: true, rooms: ["hall", "bedroom"], text: "Both of our smoke alarms are dead, the one in the hall and the one in the bedroom." },
  { id: 6, apt: 1, day: "Wed", kind: "broken", word: true, text: "Me again about the smoke alarm in our hall. It's still dead." },
  { id: 7, apt: 11, day: "Wed", kind: "unclear", word: true, text: "Our smoke alarm beeps now and then. Is that normal?" },
  { id: 8, apt: 9, day: "Wed", kind: "broken", word: false, text: "The smoke detector in the kitchen fell down and broke in two." },
  { id: 13, apt: 7, day: "Wed", kind: "fixed", word: true, text: "Our smoke alarm came off the ceiling. My brother has put it back up, and it works." },
  { id: 9, apt: 10, day: "Thu", kind: "other", word: true, text: "A car alarm on the street keeps waking us up. Can you do anything?" },
  { id: 10, apt: 2, day: "Thu", kind: "unclear", word: true, text: "The smoke alarm went off last night, but there wasn't any smoke. Should I worry?" },
  { id: 11, apt: 4, day: "Fri", kind: "broken", word: true, text: "Is anybody coming about our smoke alarm? It still doesn't work." },
  { id: 12, apt: 12, day: "Fri", kind: "broken", word: true, text: "We just moved in. There's a bracket on the ceiling, but the smoke alarm is missing." },
];

/** You put the two spare alarms up here this morning. No message says so. */
export const REPLACED = [1, 4];

/** One counted thing. There are always as many of these as the agent's number says. */
export type Item = { key: string; label: string; messages: Message[] };
export type Result = { total: number; counted: Item[]; ask: Item[]; out: Item[] };

export function run(r: Request): Result {
  const inScope = (m: Message) => !(r.known === "told" && REPLACED.includes(m.apt)) && (r.scope === "any" ? m.word : r.scope === "smoke" ? m.kind !== "other" : m.kind === "broken" || m.kind === "unclear");
  const toAsk = (m: Message) => r.unclear === "ask" && m.kind === "unclear";
  const one = (m: Message): Item => ({ key: `m${m.id}`, label: `Apt ${m.apt}, ${m.day}`, messages: [m] });
  const inn = MESSAGES.filter((m) => inScope(m) && !toAsk(m));
  const apts = [...new Set(inn.map((m) => m.apt))].map((apt) => inn.filter((m) => m.apt === apt));
  const counted =
    r.unit === "messages"
      ? inn.map(one)
      : r.unit === "apartments"
        ? apts.map((ms) => ({ key: `a${ms[0].apt}`, label: `Apt ${ms[0].apt}`, messages: ms }))
        : apts.flatMap((ms) => (ms[0].rooms ?? [""]).map((room) => ({ key: `a${ms[0].apt}${room}`, label: `Apt ${ms[0].apt}${room && `, ${room}`}`, messages: ms })));
  return { total: counted.length, counted, ask: MESSAGES.filter((m) => inScope(m) && toAsk(m)).map(one), out: MESSAGES.filter((m) => !inScope(m)).map(one) };
}

/** How many alarms are known to be broken, and that you haven't replaced yet. */
export const NEEDED = MESSAGES.filter((m, i) => m.kind === "broken" && !REPLACED.includes(m.apt) && MESSAGES.findIndex((x) => x.apt === m.apt) === i).reduce((n, m) => n + (m.rooms?.length ?? 1), 0);
/** How many of the counted messages you have to have read before you order. */
export const LOOKUPS = 2;

export type Verdict = { win: boolean; say: string; /** The items to look at next. */ look?: string[] };

export function order(r: Request, opened: readonly number[]): Verdict {
  const { total, counted } = run(r);
  if (r.proof !== "show")
    return {
      win: false,
      say: total === NEEDED
        ? "It's the right number, but you couldn't have known that. The agent gave you a number and nothing to check it with."
        : `${total > NEEDED ? "That's too many, and the store won't take them back." : "That's too few, so somebody's alarm stays broken."} You couldn't have seen that coming, because the agent gave you a number and nothing to check it with.`,
    };
  const bad = (kind: Kind) => counted.find((i) => i.messages.some((m) => m.kind === kind));
  const many = "That's too many, and the store won't take them back.";
  const other = bad("other");
  if (other) return { win: false, look: [other.key], say: `${many} Open the message from apartment ${other.messages[0].apt}. Is it about a smoke alarm?` };
  const fixed = bad("fixed");
  if (fixed) return { win: false, look: [fixed.key], say: `${many} Open the message from apartment ${fixed.messages[0].apt}. Do they still need a new alarm?` };
  const unclear = bad("unclear");
  if (unclear) return { win: false, look: [unclear.key], say: `The agent counted apartment ${unclear.messages[0].apt} without telling you it wasn't sure. Open their message. Can you tell if that alarm is broken?` };
  if (r.unit === "messages" && r.known !== "told") return { win: false, look: ["m1", "m6"], say: `${many} Open the two messages from apartment 1. How many alarms are they about?` };
  if (r.known !== "told") return { win: false, look: [`a${REPLACED[0]}`], say: `${many} Open the message from apartment ${REPLACED[0]}. ${r.known === "vague" ? "You put a new alarm up there this morning, but no message says so, and you didn't say which apartments you meant." : "You put a new alarm up there this morning. How would the agent know?"}` };
  if (r.unit !== "alarms") return { win: false, look: [r.unit === "messages" ? "m5" : "a3"], say: "That's too few, so somebody's alarm stays broken. Open the message from apartment 3. How many alarms do they need?" };
  if (new Set(counted.flatMap((i) => i.messages).filter((m) => opened.includes(m.id))).size < LOOKUPS)
    return { win: false, say: `It's the right number, but you ordered without looking anything up, so you couldn't have known. Open at least ${LOOKUPS} of the messages it counted, then order.` };
  return { win: true, say: `All ${total} alarms get fitted tomorrow, with none left over. You also know to ask apartments 11 and 2 what's going on with theirs.` };
}
