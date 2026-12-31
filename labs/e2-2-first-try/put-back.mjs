// Undoes the agent's job, so that you can ask for it again. Keeps AGENTS.md and the pieces you've added.
import { copyFileSync, rmSync } from "node:fs";

const at = (path) => new URL(path, import.meta.url);
copyFileSync(at("pieces/text.mjs"), at("reminders/src/text.mjs"));
copyFileSync(at("pieces/README.md"), at("reminders/README.md"));
rmSync(at("reminders/out"), { recursive: true, force: true });
console.log("The reminder text is as it was, and out/ is gone. Everything you added is still there.");
