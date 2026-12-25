#!/usr/bin/env node
// Compares two sets of pass/fail labels, by default yours and the grader's.
// Usage: node compare.mjs [your-labels.csv] [grader-labels.csv]
// Each file needs an "id" column and a "label" column. The ids must match answers.csv.
import fs from "node:fs";

const [yoursFile = "my-labels.csv", graderFile = "agent-grades.csv", ...extra] = process.argv.slice(2);

function stop(message) {
  console.error(message);
  process.exit(1);
}
if (extra.length || yoursFile.startsWith("-")) stop("Usage: node compare.mjs [your-labels.csv] [grader-labels.csv]");

/** Small CSV reader that handles quoted fields, doubled quotes and newlines inside quotes. */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (src[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = false;
    } else if (c === '"' && field === "") quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      rows.push([...row, field]);
      row = [];
      field = "";
    } else field += c;
  }
  if (field !== "" || row.length) rows.push([...row, field]);
  return rows.filter((r) => r.some((f) => f.trim() !== ""));
}

function read(file) {
  if (!fs.existsSync(file)) stop(`Can't find ${file}. Run this from the lab folder, and check the file has been written.`);
  const [header = [], ...rows] = parseCsv(fs.readFileSync(file, "utf8"));
  return { names: header.map((h) => h.trim().toLowerCase()), rows };
}

const answers = read("answers.csv");
const questions = new Map(answers.rows.map((r) => [r[0].trim(), r[1]]));

function labels(file) {
  const { names, rows } = read(file);
  const idAt = names.indexOf("id");
  const labelAt = names.indexOf("label");
  if (idAt < 0 || labelAt < 0) stop(`${file} needs a header line with "id" and "label" columns.`);
  const out = new Map();
  const problems = [];
  const blank = [];
  for (const r of rows) {
    const id = (r[idAt] ?? "").trim();
    const raw = (r[labelAt] ?? "").trim();
    const label = raw.toLowerCase();
    if (!questions.has(id)) problems.push(`unknown id "${id}"`);
    else if (out.has(id)) problems.push(`${id} appears twice`);
    else {
      out.set(id, label);
      if (label === "") blank.push(id);
      else if (label !== "pass" && label !== "fail") problems.push(`${id} has label "${raw}" (use pass or fail)`);
    }
  }
  const missing = [...questions.keys()].filter((id) => !out.has(id));
  if (blank.length) problems.push(`blank label for ${blank.join(", ")}`);
  if (missing.length) problems.push(`no row for ${missing.join(", ")}`);
  if (problems.length) stop(`Fix ${file} first:\n  - ${problems.join("\n  - ")}`);
  return out;
}

const yours = labels(yoursFile);
const grader = labels(graderFile);
const ids = [...questions.keys()];
const count = (y, g) => ids.filter((id) => yours.get(id) === y && grader.get(id) === g).length;
const pp = count("pass", "pass");
const pf = count("pass", "fail");
const fp = count("fail", "pass");
const ff = count("fail", "fail");
const agree = pp + ff;
const fails = fp + ff;
const pct = (n, d) => `${Math.round((100 * n) / d)}%`;
const cell = (n) => String(n).padStart(12);

console.log(`First (rows): ${yoursFile}   Second (columns): ${graderFile}\n`);
console.log(`Agreement: ${agree} of ${ids.length} (${pct(agree, ids.length)})\n`);
console.log(`              ${"second PASS".padStart(12)}${"second FAIL".padStart(12)}`);
console.log(`  first PASS  ${cell(pp)}${cell(pf)}`);
console.log(`  first FAIL  ${cell(fp)}${cell(ff)}\n`);

const differ = ids.filter((id) => yours.get(id) !== grader.get(id));
if (differ.length) {
  console.log("Where they differ:");
  for (const id of differ) console.log(`  ${id}  first ${yours.get(id)}, second ${grader.get(id)}  | ${questions.get(id)}`);
} else console.log("No differences.");

console.log("");
if (fails === 0) console.log(`${yoursFile} has no FAILs, so this says nothing about catching failures.`);
else console.log(`FAILs in ${yoursFile} that ${graderFile} missed: ${fp} of ${fails} (${pct(fp, fails)})`);
