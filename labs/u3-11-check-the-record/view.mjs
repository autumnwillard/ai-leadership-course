// Stands in for opening the tracker in your browser and choosing a filter. It only reads.
//   node view.mjs             how many open issues each team has
//   node view.mjs Reminders   that team's open issues
import { readFileSync } from "node:fs";

const open = JSON.parse(readFileSync(new URL("./tracker/issues.json", import.meta.url), "utf8")).filter((i) => i.status === "open");
const teams = [...new Set(open.map((i) => i.team))].sort();
const team = process.argv[2];

if (!team) {
  for (const t of teams) console.log(`${t.padEnd(14)}${open.filter((i) => i.team === t).length}`);
  console.log(`${"All teams".padEnd(14)}${open.length}`);
} else {
  const name = teams.find((t) => t.toLowerCase() === team.toLowerCase());
  const rows = open.filter((i) => i.team === name).sort((a, b) => a.id.localeCompare(b.id));
  console.log(name ? `${name}: ${rows.length} open issues` : `There is no team ${team}. Try ${teams.join(", ")}.`);
  for (const i of rows) console.log(`${i.id}  ${i.title}`);
}
