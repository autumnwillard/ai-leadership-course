// Tries your new check on changes where the right answer is known. For you to run, not the agent.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const here = import.meta.dirname;
let find;
try {
  ({ find } = await import("./checks/no-client-details-in-log.mjs"));
} catch (error) {
  console.log(`Couldn't load checks/no-client-details-in-log.mjs: ${error.message}`);
  process.exit(1);
}

const changes = JSON.parse(readFileSync(join(here, "answer-set.json"), "utf8"));
const count = { caught: 0, missed: 0, quiet: 0, alarm: 0 };
const SAY = { caught: "caught     ", missed: "MISSED     ", quiet: "let through", alarm: "FALSE ALARM" };

for (const bad of [true, false]) {
  console.log(bad ? "\nThese put a client's details in the log. The check should stop them.\n" : "\nThese are fine. The check should let them through.\n");
  for (const change of changes.filter((c) => c.bad === bad)) {
    const stopped = find(change.code).length > 0;
    const result = bad ? (stopped ? "caught" : "missed") : stopped ? "alarm" : "quiet";
    count[result]++;
    console.log(`  ${SAY[result]}  ${change.id}  ${change.about}`);
    if (result === "missed" || result === "alarm") console.log(change.code.trim().split("\n").map((l) => `                 | ${l}`).join("\n"));
  }
}

console.log(`\nCaught ${count.caught} of ${count.caught + count.missed} bad changes. Blocked ${count.alarm} of ${count.alarm + count.quiet} good ones.`);
