// Runs every check in this folder over the project. `npm test` calls it.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const checks = readdirSync(import.meta.dirname).filter((f) => f.endsWith(".mjs") && f !== "run.mjs");
let problems = 0;

for (const file of checks) {
  const { folders, find } = await import(`./${file}`);
  for (const folder of folders) {
    for (const name of readdirSync(join(root, folder), { recursive: true }).filter((f) => f.endsWith(".mjs"))) {
      for (const { line, message } of find(readFileSync(join(root, folder, name), "utf8"))) {
        problems++;
        console.log(`STOPPED  ${folder}/${name}, line ${line}\n         ${message}\n         (from checks/${file})`);
      }
    }
  }
}

console.log(problems ? `\n${problems} problem${problems > 1 ? "s" : ""} found.` : `All ${checks.length} checks passed.`);
process.exit(problems ? 1 : 0);
