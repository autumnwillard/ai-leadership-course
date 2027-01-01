// Runs acceptance cases against canReschedule.
//   node check.mjs                    your cases, in cases.json
//   node check.mjs some-other.json    another case file
//   add --score                       only say how many pass
import { readFileSync } from "node:fs";
import { canReschedule } from "./reschedule.mjs";

const args = process.argv.slice(2);
const scoreOnly = args.includes("--score");
const given = args.find((a) => !a.startsWith("--"));
const say = (line) => scoreOnly || console.log(line);

const RESULTS = ["allow", "needs_approval", "deny"];
const TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/;

const EXAMPLE = `[
  {
    "name": "three days ahead, first move",
    "now": "2026-11-17T09:00:00-05:00",
    "appointment": {
      "start": "2026-11-20T09:00:00-05:00",
      "officeTimeZone": "America/New_York",
      "status": "booked",
      "clientMoves": 0,
      "officeMoves": 0,
      "seriesId": null
    },
    "request": { "newStart": "2026-11-21T11:00:00-05:00", "scope": "one" },
    "expected": "allow"
  }
]`;

function problems(c) {
  const out = [];
  const a = c?.appointment ?? {};
  const r = c?.request ?? {};
  for (const [label, value] of [["now", c?.now], ["appointment.start", a.start], ["request.newStart", r.newStart]]) {
    if (typeof value !== "string" || !TIME.test(value) || Number.isNaN(Date.parse(value))) {
      out.push(`${label} must be a time with an offset, like 2026-11-17T09:00:00-05:00`);
    }
  }
  if (typeof a.officeTimeZone !== "string") out.push("appointment.officeTimeZone is missing");
  if (!["booked", "cancelled"].includes(a.status)) out.push('appointment.status must be "booked" or "cancelled"');
  for (const key of ["clientMoves", "officeMoves"]) {
    if (!Number.isInteger(a[key]) || a[key] < 0) out.push(`appointment.${key} must be a whole number, 0 or more`);
  }
  if (a.seriesId !== null && typeof a.seriesId !== "string") out.push("appointment.seriesId must be a string or null");
  if (!["one", "series"].includes(r.scope)) out.push('request.scope must be "one" or "series"');
  if (!RESULTS.includes(c?.expected)) out.push(`expected must be one of ${RESULTS.join(", ")}`);
  return out;
}

const file = given ?? "cases.json";
let cases;
try {
  cases = JSON.parse(readFileSync(given ? file : new URL(file, import.meta.url), "utf8"));
} catch (error) {
  console.log(`Can't read ${file}: ${error.message}`);
  console.log(`A case file is a JSON list like this:\n${EXAMPLE}`);
  process.exit(2);
}
if (!Array.isArray(cases) || cases.length === 0) {
  console.log(`${file} must be a JSON list with at least one case, like this:\n${EXAMPLE}`);
  process.exit(2);
}

let passed = 0;
let invalid = 0;
for (const [i, c] of cases.entries()) {
  const name = c?.name ?? `case ${i + 1}`;
  const bad = problems(c);
  if (bad.length) {
    invalid++;
    say(`BAD CASE  ${name}\n          ${bad.join("\n          ")}`);
    continue;
  }
  let got;
  try {
    const input = structuredClone({ now: c.now, appointment: c.appointment, request: c.request });
    got = canReschedule(input)?.result;
  } catch (error) {
    got = `error: ${error.message}`;
  }
  if (got === c.expected) {
    passed++;
    say(`PASS      ${name}`);
  } else {
    say(`FAIL      ${name}\n          expected ${c.expected}, got ${got}`);
  }
}
console.log(`${scoreOnly ? "" : "\n"}${passed} of ${cases.length} passed${invalid ? `, ${invalid} not run because the case is malformed` : ""}`);
process.exit(passed === cases.length ? 0 : 1);
