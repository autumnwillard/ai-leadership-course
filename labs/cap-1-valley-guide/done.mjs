#!/usr/bin/env node
// Run this when the agents say they've finished. It keeps a copy of their work, so that print.mjs can tell what you changed afterward.
// Usage: node done.mjs
import fs from "node:fs";
import { at, layout } from "./entries.mjs";

fs.rmSync(at(".first/"), { recursive: true, force: true });
fs.cpSync(at("guide/"), at(".first/"), { recursive: true });
if (fs.existsSync(at("questions.md"))) fs.copyFileSync(at("questions.md"), at(".first/questions.md"));
fs.copyFileSync(at("design/inside-cover.txt"), at(".first/inside-cover.txt"));
const bad = layout();
console.log(bad.length ? `Layout check: ${bad.length} to fix. Run node layout.mjs to see which.` : "Layout check: 24 of 24 entries passed.");
console.log("The agents' version is saved. Now it's your turn.");
