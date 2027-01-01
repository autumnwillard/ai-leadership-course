// Asks Claude one question and gives back its answer. This is the only part of the lab that uses AI.
//
//   import { askClaude } from "./ask.mjs";
//   const answer = await askClaude({ instructions: "what the AI should do, in plain words", message: "the text to read" });
//
// It uses your own Claude Code, so there's no key to set up. Every call is a new session with no tools:
// it can't open files, and it remembers nothing. You can start many calls at once, and it runs four at a time.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const MODEL = "haiku"; // the fast, cheap tier
const MOST_QUESTIONS = 150; // for the whole lab
const MOST_DOLLARS = 1; // for the whole lab, estimated from list prices
const MOST_DOLLARS_EACH = 0.05;
const AT_ONCE = 4;

const USED = path.join(import.meta.dirname, ".used.json");
const used = existsSync(USED) ? JSON.parse(readFileSync(USED, "utf8")) : { questions: 0, dollars: 0 };
const now = { questions: 0, dollars: 0, seconds: 0 };
const empty = mkdtempSync(path.join(tmpdir(), "ask-"));
let running = 0;
const waiting = [];

process.on("exit", () => {
  rmSync(empty, { recursive: true, force: true });
  if (!now.questions) return;
  console.error(`\nAI step: ${now.questions} questions, about ${(now.seconds / now.questions).toFixed(1)} seconds and $${(now.dollars / now.questions).toFixed(4)} each at list prices.`);
  console.error(`The whole lab so far: ${used.questions} of ${MOST_QUESTIONS} questions, $${used.dollars.toFixed(2)} of $${MOST_DOLLARS.toFixed(2)}.`);
});

export async function askClaude({ instructions, message }) {
  if (!instructions?.trim() || !message?.trim()) throw new Error("askClaude needs both `instructions` and `message`.");
  if (running >= AT_ONCE) await new Promise((go) => waiting.push(go));
  else running++;
  try {
    if (used.questions >= MOST_QUESTIONS || used.dollars >= MOST_DOLLARS)
      throw new Error(`The lab's limit is reached: ${used.questions} questions, $${used.dollars.toFixed(2)}. If that's what you expected, delete .used.json to go on.`);
    used.questions++;
    now.questions++;
    writeFileSync(USED, JSON.stringify(used));
    return await call(instructions, message);
  } finally {
    const next = waiting.shift();
    if (next) next();
    else running--;
  }
}

function call(instructions, message) {
  return new Promise((resolve, reject) => {
    const args = ["-p", "--model", MODEL, "--safe-mode", "--system-prompt", instructions, "--tools", "", "--strict-mcp-config", "--no-session-persistence", "--max-budget-usd", String(MOST_DOLLARS_EACH), "--output-format", "json"];
    const child = spawn("claude", args, { cwd: empty, stdio: ["pipe", "pipe", "pipe"] });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", () => reject(new Error("Can't start Claude Code. Check that typing `claude` works in this terminal.")));
    child.on("close", () => {
      let r;
      try {
        r = JSON.parse(out);
      } catch {
        return reject(new Error((err || out || "Claude Code gave no answer.").trim()));
      }
      const dollars = r.total_cost_usd ?? 0;
      used.dollars += dollars;
      now.dollars += dollars;
      now.seconds += (r.duration_ms ?? 0) / 1000;
      writeFileSync(USED, JSON.stringify(used));
      if (r.is_error || !r.result?.trim()) reject(new Error(r.result || "The answer was empty."));
      else resolve(r.result.trim());
    });
    child.stdin.on("error", () => {});
    child.stdin.end(message);
  });
}
