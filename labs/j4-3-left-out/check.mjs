#!/usr/bin/env node
// Reads my-answer.txt and says what each number leaves out. The figures come from usage-export.csv.
// Usage: node check.mjs
import fs from "node:fs";

const here = (file) => new URL(file, import.meta.url);
const SEATS = 420, STAFF = 900; // seats Merrow pays for, and everybody who works at the hotels
const rows = fs.readFileSync(here("usage-export.csv"), "utf8").trim().split(/\r?\n/).slice(1).map((line) => {
  const [, , , days, before, after] = line.split(",");
  return { days: +days, before: +before, after: +after };
});
const sum = (list, key) => list.reduce((n, r) => n + r[key], 0);
const growth = (list) => (sum(list, "after") / sum(list, "before") - 1) * 100;
const regular = rows.filter((r) => r.days >= 4);
const used = rows.filter((r) => r.days > 0).length;
const everybody = growth(rows), regulars = growth(regular);

const lines = fs.readFileSync(here("my-answer.txt"), "utf8").split(/\r?\n/).filter((l) => /:/.test(l) && !/^Type a number/.test(l));
const [people, outOf, more] = lines.map((l) => {
  const found = l.slice(l.indexOf(":") + 1).replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  return found ? Number(found[0]) : null;
});
if (lines.length !== 3 || [people, outOf, more].includes(null)) {
  console.error("my-answer.txt needs a number after each of its three colons. Fill it in, save it, and run this again.");
  process.exit(1);
}

const near = (a, b, by = 1) => Math.abs(a - b) <= by;
let good = 0;
const say = (ok, text) => {
  good += ok ? 1 : 0;
  console.log(`${ok ? "[fair]" : "[look again]"} ${text}\n`);
};

console.log("");
if (people === used) say(true, `${people} people used it on at least one day in September.`);
else if (people === regular.length) say(true, `${people} people used it on four or more days in September. That's stricter than Jude's count, and it suits this decision.`);
else if (people === rows.length) say(false, `${people} people have opened it at some point since March. Some of them didn't use it in September.`);
else say(false, `The export has ${rows.length} people in it, and ${people} doesn't match who used it in September. Which rows did you count?`);

const share = `${Math.round((people / outOf) * 100)}%`;
if (outOf === SEATS) say(true, `Out of the ${SEATS} seats that Merrow pays for, that's ${share}. The owners are deciding about seats, so this is the one to use.`);
else if (outOf === rows.length) say(false, `That's ${share}, out of people who have opened it. Who has a seat and isn't in the export?`);
else if (outOf === STAFF) say(false, `That's ${share}, out of everybody who works there. Most of them clean, cook or look after the buildings, and nobody ever gave them a seat.`);
else say(false, `Who are the ${outOf}? The owners are paying for ${SEATS} seats.`);

if (near(more, everybody)) say(true, `People who tried it finish about ${Math.round(everybody)}% more than the same people did a year earlier. That still doesn't prove that the assistant did it.`);
else if (near(more, regulars)) say(false, `${more}% is for regular users, compared with themselves a year earlier. That's a fair comparison, but it leaves out everybody who tried it and stopped, or hardly used it. What is it with them included?`);
else if (near(more, 47, 2)) say(false, `${more}% compares regular users with other people. How far apart were those two groups before Merrow had the assistant?`);
else if (near(more, growth(rows.filter((r) => r.days < 4)), 1)) say(false, `${more}% is for the people who hardly use it. What is it for everybody who tried it?`);
else say(false, `Compare the same people with themselves. Add up the 2025 column and the 2026 column for everybody in the export, and see how much it grew.`);

console.log(good === 3 ? "All three numbers fit the owners' decision." : `${good} of 3 fit the owners' decision. Change my-answer.txt and run this again.`);
