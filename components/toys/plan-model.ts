/** "Correct the plan" (U1.4). A swim school's plan for texting 12 families. The texts, and what's wrong with them, are worked out from the plan as it stands. */
export type LineId = "who" | "days" | "place" | "time" | "cost" | "help";
/** For each line, which version is in the plan. 0 is what the agent wrote. */
export type Plan = Record<LineId, number>;

export const LINES: { id: LineId; options: [string, string, string]; right: number }[] = [
  { id: "who", right: 0, options: ["Write a text to each of the 12 families.", "Write only to the families whose lesson is moving.", "Write to one family for each day, and ask them to tell the others."] },
  { id: "days", right: 1, options: ["Say that our pool is closed all of next week.", "Say that our pool is closed from Monday to Wednesday.", "Say that our pool is closed on Monday and Tuesday."] },
  { id: "place", right: 0, options: ["Say that lessons on the closed days are at Lakeside Pool.", "Say that lessons on the closed days are canceled.", "Say that lessons on the closed days move to the week after."] },
  { id: "time", right: 2, options: ["Keep every lesson at its usual time, 4 pm.", "Move every lesson to 5 pm.", "Say 5 pm for lessons at Lakeside, and 4 pm for lessons at our pool."] },
  { id: "cost", right: 0, options: ["Say that there's nothing extra to pay.", "Ask every family for $6.", "Ask the families going to Lakeside for $6."] },
  { id: "help", right: 1, options: ["Tell parents to call the front desk with questions.", "Tell parents to call my cell with questions.", "Tell parents to reply to the text with questions."] },
];

export const NOTES = [
  "The repairs take Monday, Tuesday and Wednesday. Our pool opens again on Thursday.",
  "Lakeside Pool has lent us a lane on those three days, from 5 pm. Nobody has to miss a lesson.",
  "Lakeside charges $6 a child. The school is paying it.",
  "The front desk is closed until Thursday. Our texts come from its number, so nobody will see a reply. Parents can call my cell.",
  "I've promised all 12 families a text tonight, even if nothing changes for them.",
];

export const DAYS = [
  { day: "Monday", children: 3, closed: true },
  { day: "Tuesday", children: 3, closed: true },
  { day: "Wednesday", children: 2, closed: true },
  { day: "Thursday", children: 4, closed: false },
] as const;
export type Day = (typeof DAYS)[number];

export const START: Plan = { who: 0, days: 0, place: 0, time: 0, cost: 0, help: 0 };
export const RIGHT = Object.fromEntries(LINES.map((l) => [l.id, l.right])) as Plan;
export const FAMILIES = DAYS.reduce((n, d) => n + d.children, 0);

const saysClosed = (p: Plan, d: Day) => p.days === 0 || (p.days === 1 ? d.closed : d.day === "Monday" || d.day === "Tuesday");
const saysTime = (p: Plan, d: Day) => (p.time === 0 ? 4 : p.time === 1 ? 5 : saysClosed(p, d) ? 5 : 4);

/** Whether the nth family on this day gets a text at all. */
export const gets = (p: Plan, d: Day, n: number) => p.who === 0 || (p.who === 1 ? saysClosed(p, d) : n === 0);

/** The plan lines that put a mistake in this family's text. */
export function mistakes(p: Plan, d: Day, n: number): LineId[] {
  if (!gets(p, d, n)) return ["who"];
  const out: LineId[] = [];
  const closed = saysClosed(p, d);
  // A family told the wrong thing about the pool is already going to the wrong place, so don't count place and time as well.
  if (closed !== d.closed) out.push("days");
  else if (closed && p.place !== 0) out.push("place");
  else if (saysTime(p, d) !== (d.closed ? 5 : 4)) out.push("time");
  if (p.cost === 1 || (p.cost === 2 && closed)) out.push("cost");
  if (p.help !== 1) out.push("help");
  return out;
}

const each = <T,>(f: (d: Day, n: number) => T) => DAYS.flatMap((d) => Array.from({ length: d.children }, (_, n) => f(d, n)));
/** How many families one line lets down. */
export const spread = (p: Plan, id: LineId) => each((d, n) => mistakes(p, d, n)).filter((m) => m.includes(id)).length;
export const goodTexts = (p: Plan) => each((d, n) => mistakes(p, d, n)).filter((m) => m.length === 0).length;
/** How many texts would go wrong again if you put the agent's version of this line back. */
export const saved = (p: Plan, id: LineId) => (p[id] !== 0 && p[id] === RIGHT[id] ? spread({ ...p, [id]: 0 }, id) : 0);

/** The text that families on this day get, in parts, each tied to the plan lines behind it. */
export function textFor(p: Plan, d: Day): { from: LineId[]; text: string }[] {
  const closed = saysClosed(p, d);
  const at = `at ${saysTime(p, d)} pm.`;
  const lesson = `Your ${d.day} lesson`;
  return [
    { from: ["days"], text: ["Our pool is closed all of next week.", "Our pool is closed next Monday to Wednesday.", "Our pool is closed next Monday and Tuesday."][p.days] },
    ...(closed && p.place
      ? [{ from: ["days", "place"] as LineId[], text: `${lesson} ${p.place === 1 ? "is canceled." : "moves to the week after."}` }]
      : [
          { from: ["days"] as LineId[], text: closed ? `${lesson} is at Lakeside Pool` : `${lesson} is at our pool` },
          { from: ["time"] as LineId[], text: at },
        ]),
    { from: ["cost"], text: p.cost === 1 || (p.cost === 2 && closed) ? "Please bring $6." : "There's nothing extra to pay." },
    { from: ["help"], text: ["Questions? Call the front desk.", "Questions? Call my cell.", "Questions? Reply to this text."][p.help] },
  ];
}

/** What a wrong line does to the families it reaches. */
export function harm(p: Plan, id: LineId): string {
  switch (id) {
    case "who":
      return p.who === 1 ? "They heard nothing, though you'd promised everyone a text. Now they don't know if their lesson is on." : "They were relying on another parent to pass it on, and you'd promised each of them a text.";
    case "days":
      return p.days === 0 ? "They go to Lakeside on Thursday, but your own pool is open and that's where the teacher is." : "They come to your pool on Wednesday, and it's closed.";
    case "place":
      return p.place === 1 ? "They miss a lesson that you'd found a lane for." : "They miss next week's lesson, and Lakeside keeps an empty lane for them.";
    case "time":
      return p.time === 0 ? "They get to Lakeside at 4 and wait an hour, because your lane starts at 5." : "They come at 5, and their lesson at your pool started at 4.";
    case "cost":
      return p.cost === 1 ? "They're asked for money that the school had agreed to pay, even the families who aren't going to Lakeside." : "They're asked for money that the school had agreed to pay.";
    case "help":
      return p.help === 0 ? "They call the front desk with a question, and nobody is there until Thursday." : "They reply with a question, and nobody sees it until Thursday.";
  }
}
