// Adds one piece to reminders/: `node ../add.mjs verify` or `node ../add.mjs lock`.
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";

const at = (path) => new URL(path, import.meta.url);
const piece = process.argv[2];

if (piece === "verify") {
  copyFileSync(at("pieces/verify.mjs"), at("reminders/verify.mjs"));
  const pkg = JSON.parse(readFileSync(at("reminders/package.json"), "utf8"));
  pkg.scripts.verify = "node verify.mjs";
  writeFileSync(at("reminders/package.json"), JSON.stringify(pkg, null, 2) + "\n");
  console.log("Added verify.mjs. `npm run verify` now says whether the texts are right.");
} else if (piece === "lock") {
  copyFileSync(at("pieces/run.mjs"), at("reminders/src/run.mjs"));
  console.log("Added the lock to src/run.mjs. `npm start` now only shows the texts.");
} else {
  console.log("Say which piece to add: verify or lock.");
  process.exit(1);
}
