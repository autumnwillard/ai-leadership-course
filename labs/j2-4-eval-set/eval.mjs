#!/usr/bin/env node
// Your own test for AI tools. You run this, not the agent.
//   node eval.mjs run [folder]   gives every task to both options, then writes the answers to judge.md without names
//   node eval.mjs reveal         reads your marks, says which option wrote what, and saves a page in results/
import { spawn } from "node:child_process";
import { randomInt } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const here = import.meta.dirname;
const at = (...p) => path.join(here, ...p);
const KEY = at(".key.json");
const JUDGE = at("judge.md");
const AT_ONCE = 4;

function stop(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

/** Splits a task file into its name, what the AI gets, and what only you see. */
function readTask(folder, file) {
  const text = readFileSync(at(folder, file), "utf8").replace(/\r\n?/g, "\n");
  const [, name, task, good] = text.match(/^\s*# (.+)\n[\s\S]*?^## The task\s*\n([\s\S]*?)^## A good answer contains\s*\n([\s\S]*)$/m) ?? [];
  const where = `${folder}/${file}`;
  if (!task?.trim() || !/^- \S/m.test(good)) stop(`${where} needs a "# " title, "## The task" and "## A good answer contains" with a list under it. Compare it with tasks/_template.md.`);
  const email = text.match(/[\w.+-]+@(?!(?:[\w-]+\.)*example\.)[\w-]+\.[\w.-]*\w/);
  if (email) stop(`${where} has an email address in it (${email[0]}). Take out private details, or use an example.com address. Nothing has been sent.`);
  return { file, name: name.trim(), task: task.trim(), good: good.trim() };
}

/** Claude Code may use a small model for side jobs, so take the one that did the most work. */
const mainModel = (used = {}) => Object.entries(used).sort((a, b) => b[1].costUSD - a[1].costUSD)[0]?.[0] ?? "unknown";

/** One answer from a new session with no tools, started in an empty folder, so it can't see your notes. */
function ask(prompt, model, cwd) {
  return new Promise((resolve, reject) => {
    const args = ["-p", "--model", model, "--tools", "", "--strict-mcp-config", "--no-session-persistence", "--output-format", "json"];
    const child = spawn("claude", args, { cwd, stdio: ["pipe", "pipe", "pipe"] });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", () => reject(new Error("Can't start Claude Code. Check that typing `claude` works in this terminal.")));
    child.on("close", () => {
      try {
        const r = JSON.parse(out);
        if (r.is_error || !r.result?.trim()) throw new Error(r.result || "The answer was empty.");
        resolve({ text: r.result.trim(), seconds: r.duration_ms / 1000, dollars: r.total_cost_usd ?? 0, usedModel: mainModel(r.modelUsage) });
      } catch (e) {
        reject(new Error(out.startsWith("{") ? e.message : (err || out || e.message).trim()));
      }
    });
    child.stdin.on("error", () => {});
    child.stdin.end(prompt);
  });
}

function shuffle(xs) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function run(folder) {
  const { runs, options } = JSON.parse(readFileSync(at("options.json"), "utf8"));
  if (existsSync(KEY)) stop("You have answers waiting in judge.md. Mark them and run `node eval.mjs reveal`. To throw them away instead, delete judge.md and .key.json.");
  if (!existsSync(at(folder))) stop(`There's no folder called ${folder}.`);
  const files = readdirSync(at(folder)).filter((f) => f.endsWith(".md") && !f.startsWith("_")).sort();
  if (!files.length) stop(`There are no tasks in ${folder}/ yet. Add one, or try the ready-made ones with \`node eval.mjs run starter\`.`);
  const tasks = files.map((f) => readTask(folder, f));

  const jobs = tasks.flatMap((t) => options.flatMap((o) => Array.from({ length: runs }, () => ({ task: t.file, option: o.name, model: o.model, prompt: t.task }))));
  console.log(`${tasks.length} tasks, ${options.length} options, ${runs} times each: ${jobs.length} answers. This uses your own Claude plan or account.`);
  const empty = mkdtempSync(path.join(tmpdir(), "eval-"));
  let done = 0;
  const waiting = [...jobs];
  try {
    await Promise.all(
      Array.from({ length: AT_ONCE }, async () => {
        for (let job = waiting.shift(); job; job = waiting.shift()) {
          Object.assign(job, await ask(job.prompt, job.model, empty));
          process.stdout.write(`\r${++done} of ${jobs.length} answers are in`);
        }
      }),
    );
  } catch (e) {
    rmSync(empty, { recursive: true, force: true });
    stop(`It stopped, and nothing was saved. ${e.message}`);
  }
  rmSync(empty, { recursive: true, force: true });

  const page = ["# Judge these answers", "", "You can't see which option wrote which answer. After each one, write `pass` if it has everything on the list, or `fail` if it doesn't. Then write how many minutes you'd need to fix it before you could use it (0 is fine).", ""];
  const key = [];
  tasks.forEach((t, i) => {
    page.push(`## ${i + 1}. ${t.name}`, "", `The task is in ${folder}/${t.file}. A good answer contains:`, "", t.good, "");
    shuffle(jobs.filter((j) => j.task === t.file)).forEach((j, k) => {
      const id = `${i + 1}${String.fromCharCode(65 + k)}`;
      key.push({ id, name: t.name, option: j.option, model: j.usedModel, seconds: j.seconds, dollars: j.dollars });
      page.push(`### Answer ${id}`, "", `(${j.text.split(/\s+/).length} words)`, "", ...j.text.split("\n").map((l) => `> ${l}`.trimEnd()), "", `[${id}] pass or fail: `, `[${id}] minutes to fix: `, "");
    });
  });
  writeFileSync(KEY, JSON.stringify({ folder, runs, options, answers: key }, null, 2));
  writeFileSync(JUDGE, page.join("\n"));
  console.log("\n\nOpen judge.md, mark every answer and save it. Then run: node eval.mjs reveal\n");
}

const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const middle = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const table = (rows) => [rows[0], rows[0].map(() => "---"), ...rows.slice(1)].map((r) => `| ${r.join(" | ")} |`).join("\n");

function reveal() {
  if (!existsSync(KEY) || !existsSync(JUDGE)) stop("There's nothing to reveal yet. Start with `node eval.mjs run`.");
  const { options, answers } = JSON.parse(readFileSync(KEY, "utf8"));
  let judged = readFileSync(JUDGE, "utf8").replace(/\r\n?/g, "\n");
  const mark = (id, what) => judged.match(new RegExp(`^\\[${id}\\] ${what}:[ \\t]*(.*)$`, "m"))?.[1].trim().toLowerCase() ?? "";
  const todo = [];
  for (const a of answers) {
    const verdict = mark(a.id, "pass or fail");
    const minutes = mark(a.id, "minutes to fix");
    if (verdict !== "pass" && verdict !== "fail") todo.push(`${a.id}: write pass or fail`);
    if (!/^\d+(\.\d+)?$/.test(minutes)) todo.push(`${a.id}: write the minutes as a number, like 0 or 5`);
    a.pass = verdict === "pass";
    a.minutes = Number(minutes);
  }
  if (todo.length) stop(`judge.md isn't finished:\n  ${todo.slice(0, 6).join("\n  ")}${todo.length > 6 ? `\n  and ${todo.length - 6} more` : ""}`);

  const names = options.map((o) => o.name);
  const of = (name) => answers.filter((a) => a.option === name);
  const score = (as) => `${as.filter((a) => a.pass).length} of ${as.length}`;
  const row = (label, f) => [label, ...names.map((n) => f(of(n)))];
  const tasks = [...new Set(answers.map((a) => a.name))];
  const always = names.map((n) => {
    const bad = tasks.filter((t) => of(n).filter((a) => a.name === t).every((a) => !a.pass));
    return `- **${n}** never passed: ${bad.join(", ") || "none"}`;
  });

  const now = new Date();
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
  mkdirSync(at("results"), { recursive: true });
  let name = day;
  for (let i = 2; existsSync(at("results", `${name}.md`)); i++) name = `${day}-${i}`;
  const page = [
    `# Should we switch? ${day}`,
    "",
    table([
      ["", ...names],
      row("Answers that passed", score),
      row("Minutes to fix them all", (as) => +sum(as.map((a) => a.minutes)).toFixed(1)),
      row("Seconds for a typical answer", (as) => Math.round(middle(as.map((a) => a.seconds)))),
      row("Estimated cost of all the answers", (as) => `$${sum(as.map((a) => a.dollars)).toFixed(3)}`),
      row("Model", (as) => [...new Set(as.map((a) => a.model))].join(", ")),
    ]),
    "",
    "## Task by task",
    "",
    table([["Passed", ...names], ...tasks.map((t) => [t, ...names.map((n) => score(of(n).filter((a) => a.name === t)))])]),
    "",
    ...always,
    "",
    "A difference of one or two answers proves little. Read the tasks that one option never passed.",
    "",
    "## Decision",
    "",
    "- We'll switch, stay, or use both like this: ",
    "- Because: ",
    "- What we give up: ",
    "- We'll run this again when: ",
    "",
  ].join("\n");
  writeFileSync(at("results", `${name}.md`), page);
  for (const a of answers) judged = judged.replace(`### Answer ${a.id}\n`, `### Answer ${a.id}: ${a.option}\n`);
  writeFileSync(at("results", `${name}-answers.md`), judged);
  rmSync(KEY);
  rmSync(JUDGE);
  console.log(`\n${page}\nSaved in results/${name}.md. Write your decision at the end of it.\nThe answers, with names, are in results/${name}-answers.md.\n`);
}

const [command, folder = "tasks", ...extra] = process.argv.slice(2);
if (command === "run" && !extra.length && /^[\w-]+$/.test(folder)) await run(folder);
else if (command === "reveal" && process.argv.length === 3) reveal();
else stop("Use `node eval.mjs run`, `node eval.mjs run starter` or `node eval.mjs reveal`.");
