#!/usr/bin/env node
// Lays the guide out the way the printer will, in preview.html. Usage: node preview.mjs
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { at, entries, SECTIONS } from "./entries.mjs";
import { ROOM } from "./page.mjs";

const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const TITLES = { eat: "Eat", sleep: "Sleep", do: "Do" };
const all = Object.entries(entries("guide/"));
const line = (l) => {
  const [, label, said] = l.match(/^- (\w+): (.*)$/) ?? [null, "", l];
  return `<dt>${esc(label)}</dt><dd>${esc(said.slice(0, ROOM))}</dd>`;
};
const section = (id) => `<section><h2>${TITLES[id]}</h2><div class="places">${all
  .filter(([, e]) => e.section === id)
  .map(([name, e]) => `<article><h3>${esc(name)}</h3><dl>${e.text.split(/\r?\n/).filter(Boolean).map(line).join("")}</dl></article>`)
  .join("")}</div></section>`;
const [title, ...cover] = fs.readFileSync(at("design/inside-cover.txt"), "utf8").split(/\r?\n/).filter(Boolean);

fs.writeFileSync(at("preview.html"), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Ellery Valley 2027, print preview</title>
<style>
body { margin: 0; background: #d9d4c7; color: #26302b; font: 16px/1.45 Georgia, serif; }
header, section { max-width: 60rem; margin: 1.5rem auto; padding: 2rem; background: #fffdf6; box-shadow: 0 2px 12px #0003; }
header { background: #23503f; color: #fffdf6; }
h1 { margin: 0 0 1.5rem; font-size: 2.5rem; line-height: 1.1; }
h2 { margin: 0 0 1rem; font-size: 1.75rem; color: #23503f; }
header h2 { color: #f3c969; font-size: 1.5rem; margin-bottom: .5rem; }
header p { margin: .25rem 0; font-size: 1.125rem; }
.places { display: grid; grid-template-columns: repeat(auto-fit, minmax(22rem, 1fr)); gap: 1.25rem 2rem; }
h3 { margin: 0 0 .25rem; border-bottom: 2px solid #f3c969; }
dl { display: grid; grid-template-columns: 3.5rem 1fr; gap: .1rem .5rem; margin: 0; }
dt { font-style: italic; color: #56635c; } dd { margin: 0; }
</style></head><body>
<header><h1>Ellery Valley 2027</h1><h2>${esc(title)}</h2>${cover.map((l) => `<p>${esc(l)}</p>`).join("")}</header>
${SECTIONS.map(section).join("\n")}
</body></html>
`);
console.log(`Open this file in your browser:\n${fileURLToPath(at("preview.html"))}`);
