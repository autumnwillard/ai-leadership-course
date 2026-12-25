#!/usr/bin/env bash
# Compares an agent's routes with human labels.
# Usage: bash score-routes.sh [routes.csv] [answer-key.csv] [week-45.csv]
# For the second batch: bash score-routes.sh routes-46.csv answer-key-46.csv week-46.csv
# Exits 0 when it could score the file (even with mismatches), 2 when it couldn't.

routes="${1:-routes.csv}"
key="${2:-answer-key.csv}"
items="${3:-week-45.csv}"
for f in "$routes" "$key" "$items"; do
  if [ ! -f "$f" ]; then
    echo "Missing file: $f"
    echo "Usage: bash score-routes.sh [routes.csv] [answer-key.csv] [items.csv]"
    exit 2
  fi
done

node - "$routes" "$key" "$items" <<'JS'
const fs = require("node:fs");
const [routesFile, keyFile, itemsFile] = process.argv.slice(2);
const ROUTES = ["scheduling", "integrations", "billing", "support-ops", "needs-human"];

function parse(file) {
  const s = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"' && field === "") quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = ""; }
    else field += c;
  }
  if (field !== "" || row.length) { row.push(field.replace(/\r$/, "")); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((v) => v.trim() !== ""));
  if (!head) fail(`${file} is empty`);
  const names = head.map((h) => h.trim().toLowerCase());
  return { names, rows: body.map((r) => Object.fromEntries(names.map((n, i) => [n, (r[i] ?? "").trim()]))) };
}

function fail(msg) {
  console.log(`Can't score: ${msg}`);
  process.exit(2);
}

function byId(file, needed) {
  const { names, rows } = parse(file);
  for (const n of needed) if (!names.includes(n)) fail(`${file} has no "${n}" column`);
  const map = new Map();
  for (const r of rows) {
    if (map.has(r.id)) fail(`${file} lists ${r.id} twice`);
    map.set(r.id, r);
  }
  return map;
}

const key = byId(keyFile, ["id", "route", "duplicate_of"]);
const got = byId(routesFile, ["id", "route", "sure"]);
const items = byId(itemsFile, ["id", "text"]);

const extra = [...got.keys()].filter((id) => !key.has(id));
if (extra.length) fail(`${routesFile} has ids that aren't in ${keyFile}: ${extra.join(", ")}`);

const per = Object.fromEntries(ROUTES.map((r) => [r, { n: 0, ok: 0 }]));
const misses = [];
let ok = 0, unsure = 0, unsureMiss = 0, dups = 0, dupsFound = 0, dupsWrong = 0;
for (const [id, want] of key) {
  const have = got.get(id);
  const route = have ? have.route.toLowerCase() : "(no row)";
  const flagged = have ? have.sure.toLowerCase() !== "yes" : false;
  per[want.route].n++;
  if (flagged) unsure++;
  if (route === want.route) { ok++; per[want.route].ok++; }
  else {
    if (flagged) unsureMiss++;
    misses.push({ id, want: want.route, route, flagged, reason: have?.reason ?? "" });
  }
  const dup = have?.duplicate_of ?? "";
  if (want.duplicate_of) { dups++; if (dup === want.duplicate_of) dupsFound++; }
  else if (dup) dupsWrong++;
}

const pct = Math.round((ok / key.size) * 100);
console.log(`Overall agreement: ${ok} of ${key.size} (${pct}%)\n`);
console.log("By human label:");
for (const r of ROUTES) console.log(`  ${r.padEnd(13)} ${per[r].ok} of ${per[r].n}`);
console.log(`\nFlagged unsure: ${unsure} items. Mismatches that were flagged: ${unsureMiss} of ${misses.length}.`);
console.log(`Duplicates: ${dupsFound} of ${dups} found, ${dupsWrong} wrongly marked.`);
console.log(`\nMismatches (${misses.length}):`);
for (const m of misses) {
  const mark = m.route === "(no row)" ? "(left out of the file)" : m.flagged ? "(flagged unsure)" : "(marked sure)";
  console.log(`\n${m.id}  human: ${m.want}  agent: ${m.route}  ${mark}`);
  console.log(`  text:   ${items.get(m.id)?.text ?? "?"}`);
  if (m.reason) console.log(`  reason: ${m.reason}`);
}
if (!misses.length) console.log("  none");
JS
