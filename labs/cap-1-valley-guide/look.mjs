#!/usr/bin/env node
// Finds a word in every entry and every reply. Usage: node look.mjs hostel
import fs from "node:fs";
import { at, entries, SECTIONS } from "./entries.mjs";

const word = process.argv.slice(2).join(" ").toLowerCase();
if (!word) {
  console.error("Type a word after it, for example: node look.mjs hostel");
  process.exit(1);
}
let found = 0;
const show = (where, text) => {
  found++;
  console.log(`\n${where}\n${text.trim().replace(/^/gm, "    ")}`);
};
for (const [name, { section, text }] of Object.entries(entries("guide/")))
  if (`${name}\n${text}`.toLowerCase().includes(word)) show(`GUIDE, ${section}: ${name}`, text);
for (const section of SECTIONS)
  for (const file of fs.readdirSync(at(`replies/${section}/`)).sort()) {
    const text = fs.readFileSync(at(`replies/${section}/${file}`), "utf8");
    if (text.toLowerCase().includes(word)) show(`REPLY, ${section}/${file}`, text.replace(/^Subject:.*\r?\n/m, ""));
  }
console.log(found ? "" : `Nothing in the guide or the replies has "${word}" in it.`);
