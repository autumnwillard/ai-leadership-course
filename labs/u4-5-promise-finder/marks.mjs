#!/usr/bin/env node
// Your marks, and how the tool does against them. You run this, not the agent.
//   node marks.mjs              mark the 12 messages
//   node marks.mjs marcus       see where Marcus marked them differently
//   node marks.mjs search       score a plain search for "I'll" and "I will"
//   node marks.mjs score        score the tool (found.csv)
//   node marks.mjs new          mark the 8 new messages
//   node marks.mjs score new    score the tool on those (new-found.csv). "search new" does the same for the plain search
//   node marks.mjs change m05   switch one of your marks
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";

const at = (f) => path.join(import.meta.dirname, f);
const MARKS = at("my-marks.json");

function stop(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

/** Small CSV reader that handles quoted fields, doubled quotes and newlines inside quotes. */
function parseCsv(text) {
  const rows = [[""]];
  let quoted = false;
  for (const c of text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").replace(/""/g, "\u0000")) {
    const row = rows.at(-1);
    if (c === '"') quoted = !quoted;
    else if (c === "," && !quoted) row.push("");
    else if (c === "\n" && !quoted) rows.push([""]);
    else if (c === "\u0000") row[row.length - 1] += quoted ? '"' : "";
    else row[row.length - 1] += c;
  }
  const [head, ...body] = rows.filter((r) => r.some((f) => f.trim()));
  if (!head) return [];
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim().toLowerCase(), (r[i] ?? "").trim()])));
}
const csv = (file) => parseCsv(readFileSync(at(file), "utf8"));
const marks = existsSync(MARKS) ? JSON.parse(readFileSync(MARKS, "utf8")) : {};
const save = () => writeFileSync(MARKS, JSON.stringify(marks, null, 2));
const show = (m) => `${m.id}  To ${m.to}: "${m.message}"`;
const yes = (v) => /^(y|yes|true)$/i.test(v ?? "");

async function mark(messages, next) {
  const todo = messages.filter((m) => !marks[m.id]);
  if (todo.length) console.log(`\nYou sent these. Is there a promise in it that you'd want on your list? Type y or n.\n`);
  const lines = createInterface({ input: process.stdin });
  const typed = lines[Symbol.asyncIterator]();
  for (const m of todo) {
    console.log(show(m));
    for (;;) {
      process.stdout.write("  y or n: ");
      const { value, done } = await typed.next();
      if (done) {
        console.log("\nYour marks so far are saved. Run this again to go on.");
        process.exit(0);
      }
      const a = value.trim().toLowerCase();
      if (["y", "yes", "n", "no"].includes(a)) {
        marks[m.id] = a[0] === "y" ? "yes" : "no";
        save();
        break;
      }
    }
  }
  lines.close();
  const on = messages.filter((m) => marks[m.id] === "yes").length;
  console.log(`\nAll ${messages.length} are marked: ${on} promises, ${messages.length - on} not. ${next}\n`);
}

function needMarks(messages, how) {
  const left = messages.filter((m) => !marks[m.id]).length;
  if (left) stop(`You have ${left} messages to mark first. Run: ${how}`);
}

/** Compares a yes or no for every message with yours. */
function score(name, messages, said) {
  const off = messages.filter((m) => said(m) !== marks[m.id]);
  const missed = off.filter((m) => marks[m.id] === "yes");
  const extra = off.filter((m) => marks[m.id] === "no");
  console.log(`\n${name}: ${messages.length - off.length} of ${messages.length} the same as you.`);
  if (missed.length) console.log(`\nPromises it missed (${missed.length}):\n  ${missed.map(show).join("\n  ")}`);
  if (extra.length) console.log(`\nNot promises, but it listed them (${extra.length}):\n  ${extra.map(show).join("\n  ")}`);
  console.log("");
}

const [command = "mark", extra, ...more] = process.argv.slice(2);
const first = csv("messages.csv");
const isNew = command === "new" || extra === "new";
const messages = isNew ? csv("new-messages.csv") : first;
if (more.length) stop("That's more than I understand. The commands are at the top of marks.mjs.");

if (command === "mark" && !extra) await mark(first, "Now see what Marcus thinks: node marks.mjs marcus");
else if (command === "new" && !extra) await mark(messages, "Now run the tool on them.");
else if (command === "marcus" && !extra) {
  needMarks(first, "node marks.mjs");
  const theirs = Object.fromEntries(csv("marcus-marks.csv").map((m) => [m.id, m]));
  const off = first.filter((m) => theirs[m.id].mark !== marks[m.id]);
  console.log(`\nYou and Marcus gave the same mark to ${first.length - off.length} of ${first.length}.\n`);
  for (const m of off) console.log(`${show(m)}\n  You: ${marks[m.id]}. Marcus: ${theirs[m.id].mark}.${theirs[m.id].why ? ` "${theirs[m.id].why}"` : " Read this one again. Marcus thought it was clear."}\n`);
  if (!off.length) console.log(`That's rare. Here's why Marcus chose what they did, so you can check that you had the same reasons:\n\n${first.filter((m) => theirs[m.id].why).map((m) => `${show(m)}\n  ${theirs[m.id].mark}: "${theirs[m.id].why}"`).join("\n")}\n`);
} else if (command === "search" && (!extra || isNew)) {
  needMarks(messages, isNew ? "node marks.mjs new" : "node marks.mjs");
  score("A plain search for \"I'll\" and \"I will\"", messages, (m) => (/\bI(['’]ll| will)\b/i.test(m.message) ? "yes" : "no"));
} else if (command === "score" && (!extra || isNew)) {
  needMarks(messages, isNew ? "node marks.mjs new" : "node marks.mjs");
  const file = isNew ? "new-found.csv" : "found.csv";
  if (!existsSync(at(file))) stop(`There's no ${file} yet. The tool has to write it first.`);
  const found = Object.fromEntries(csv(file).map((f) => [f.id, f.promise]));
  const gone = messages.filter((m) => !found[m.id]).map((m) => m.id);
  if (gone.length) stop(`${file} has no yes or no for ${gone.join(", ")}. Ask the agent to fix the tool: every message needs a row, with "id" and "promise" columns.`);
  score("Your tool", messages, (m) => (yes(found[m.id]) ? "yes" : "no"));
} else if (command === "change" && marks[extra]) {
  marks[extra] = marks[extra] === "yes" ? "no" : "yes";
  save();
  console.log(`\n${extra} is now marked ${marks[extra]}.\n`);
} else stop("I don't know that one. The commands are at the top of marks.mjs.");
