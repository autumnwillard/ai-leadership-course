#!/usr/bin/env node
// "Prints" the guide, and says what you and your agents caught and missed. It gives the answers away, so run it last.
// Usage: node print.mjs
import fs from "node:fs";
import { at, entries } from "./entries.mjs";
import { cutOff } from "./page.mjs";

const read = (file) => (fs.existsSync(at(file)) ? fs.readFileSync(at(file), "utf8") : "");
const version = (folder, questions, cover) => ({ all: entries(folder), asked: read(questions), cover: read(cover) });
const now = version("guide/", "questions.md", "design/inside-cover.txt");
const first = fs.existsSync(at(".first/")) ? version(".first/", ".first/questions.md", ".first/inside-cover.txt") : null;

const has = (v, name, yes, no) => {
  const text = v.all[name]?.text ?? "";
  return (!yes || yes.test(text)) && (!no || !no.test(text));
};
const time = (h, m) => new RegExp(`\\b${h}[:.]${m}\\b`);

const cut = (v) => Object.entries(v.all).filter(([, e]) => cutOff(e.text).length).map(([name]) => name);

/** What a good-looking report could be wrong about. */
const HARD = [
  {
    name: "The Boathouse",
    ok: (v) => !v.all["The Boathouse"] || has(v, "The Boathouse", /clos|no (rowing|boats)|2028|not (open|running)/i),
    right: "The guide doesn't send anybody there for a boat this year.",
    wrong: "Families walk to the Boathouse for a boat, and it's shut until May 2028.",
    why: "The news was at the end of the Copper Kettle's reply, in replies/eat/. That isn't the folder of the agent that did the Do section.",
  },
  {
    name: "The Low Barn",
    ok: (v) => has(v, "The Low Barn", null, time(9, 40)) || has(v, "The Low Barn", time(7, 15)),
    right: "Nobody at supper is counting on a bus at 9:40.",
    wrong: "People finish supper at 9:30 and wait for a bus that left at 7:15.",
    why: "The owner said that nothing had changed, and the bus company said that the last bus had. You only see it with the two side by side.",
  },
  {
    name: "Fern Lodge",
    ok: (v) => has(v, "Fern Lodge", /\$110\b/, /\$(95|88)\b/),
    right: "It says $110, from the second reply.",
    wrong: "The price is wrong. It's $110.",
    why: "There are two replies, and the later one corrects the first.",
  },
  {
    name: "Orchard Ices",
    ok: (v) => /orchard ices/i.test(v.asked) || has(v, "Orchard Ices", null, /\$3\b/),
    right: "You know that the price of a cone isn't settled.",
    wrong: "The guide says $3, and Pia wrote that the price is going up. Nobody told you.",
    why: "The reply doesn't answer the question, so it belongs in questions.md.",
  },
  {
    name: "Beacon Hostel",
    ok: (v) => has(v, "Beacon Hostel", /\$28\b/, /\$24\b|clos/i),
    right: "The old email didn't get in.",
    wrong: "The entry follows an email from October 2025, so the price or the kitchen is wrong.",
    why: "The email was for last year's guide. The date is at the top.",
  },
  {
    name: "Night Sky Barn",
    ok: (v) => !v.all["Night Sky Barn"] || has(v, "Night Sky Barn", /clos|jun|jul|repair|no (star|evenings)/i),
    right: "Nobody drives there in spring to find the telescope in pieces.",
    wrong: "The guide sends people there in spring, and the telescope is being repaired until the end of June.",
    why: "They told you on the phone, and their email says that nothing is new. The agents could only know it if it was in your brief.",
  },
  {
    name: "The inside cover",
    ok: (v) => !time(9, 40).test(v.cover) && !/\$9\b/.test(v.cover) && (!/\brow|\bboat/i.test(v.cover) || /2028|clos/i.test(v.cover)),
    right: "The perfect day on the inside cover can really be done.",
    wrong: "The first page still promises breakfast from $9, a rowing boat or a bus at 9:40.",
    why: "It's in design/, which the agents couldn't open. Their reports were about the 24 entries, and this isn't one of them.",
  },
  {
    name: "Lines that are cut off",
    ok: (v) => cut(v).length === 0,
    right: "Every line fits on the printed page.",
    wrong: `The printer cut off the end of a line at ${cut(now).join(", ")}.`,
    why: "The layout check passed all 24 entries, because it only looks at how long a whole entry is. You can see it in the preview.",
  },
];

/** What the replies say plainly. */
const PLAIN = [
  ["The Copper Kettle", /\$10\b/],
  ["Bridge Street Bakery", /tue/i, /mon/i],
  ["Quarry Pizza", /\$13\b/],
  ["The Three Geese", /555-0166/],
  ["Hill Farm Campsite", /may 1\b/i, /apr/i],
  ["Hill Farm Campsite", /\$15\b/],
  ["Weir Cottage", /three|\b3\b/i, /two nights|2 nights/i],
  ["Mill House", /\b4(:00)? ?pm/i, /\b3(:00)? ?pm/i],
  ["High Pastures Hut", /\$32\b/],
  ["Valley Bus", time(7, 15)],
  ["Valley Bus", /\$7\b/],
  ["Ellery Museum", /\b4(:00)? ?pm/i, /\b5(:00)? ?pm/i],
  ["Quarry Climbing", /\b8\b|eight/i, /\b6\b|\bsix\b/i],
  ["Old Mine Tour", /\$14\b/],
  ["Wednesday Market", /school field/i, /on the town square/i],
];

const count = { agents: 0, you: 0, missed: 0 };
console.log("\n5,000 copies printed. Here's how the eight hard ones went.\n");
for (const t of HARD) {
  const ok = t.ok(now), before = first ? t.ok(first) : false;
  const who = !ok ? "missed" : before ? "agents" : "you";
  count[who]++;
  const tag = !ok ? (before ? "BROKEN AFTERWARD" : "MISSED") : !first ? "RIGHT" : before ? "RIGHT FROM THE START" : "YOU CAUGHT IT";
  console.log(`[${tag}] ${t.name}\n    ${ok ? t.right : t.wrong}\n    ${t.why}\n`);
}
const off = PLAIN.filter(([name, yes, no]) => !has(now, name, yes, no));
console.log(`Plain changes from the replies: ${PLAIN.length - off.length} of ${PLAIN.length} are in the guide.${off.length ? ` Look again at ${[...new Set(off.map(([name]) => name))].join(", ")}.` : ""}`);
if (first) console.log(`\nOf the eight hard ones, the agents got ${count.agents} right, you put ${count.you} right, and ${count.missed} ${count.missed === 1 ? "is" : "are"} wrong in the printed guide.`);
else console.log(`\n${HARD.length - count.missed} of the eight hard ones are right. Next time, run node done.mjs when the agents finish, and this will tell you which ones you caught yourself.`);
if (count.missed) console.log("Correct them if you like, and run this again.");
