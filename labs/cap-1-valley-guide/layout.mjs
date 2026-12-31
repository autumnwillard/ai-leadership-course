#!/usr/bin/env node
// Checks that all 24 entries are there, with their four lines, and that none is too long. Usage: node layout.mjs
import { layout } from "./entries.mjs";

const bad = layout();
console.log(bad.length ? `Not ready:\n${bad.map((b) => `- ${b}`).join("\n")}` : "24 of 24 entries passed.");
process.exitCode = bad.length ? 1 : 0;
