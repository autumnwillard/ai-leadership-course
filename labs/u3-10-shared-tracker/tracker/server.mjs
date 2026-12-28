// A practice issue tracker for the course labs. It runs only on your computer and needs nothing
// installed but Node. Claude Code starts it and talks to it over standard input and output (MCP).
// The issues are in issues.json, and every change is added to activity.md. issues.md shows the
// issues the way your colleagues would see them. It's written again after every change.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

const ISSUES = new URL("./issues.json", import.meta.url);
const ACTIVITY = new URL("./activity.md", import.meta.url);
const READABLE = new URL("./issues.md", import.meta.url);
const PAGE = 20;
const load = () => JSON.parse(readFileSync(ISSUES, "utf8"));

function save(all) {
  writeFileSync(ISSUES, JSON.stringify(all, null, 2) + "\n");
  show(all);
}
function show(all) {
  const one = (i) => [
    `## ${i.id} ${i.title}`,
    `**${i.status === "open" ? "Open" : "Closed"}.** Team: ${i.team}. Priority: ${i.priority}. Opened ${i.created} by ${i.reporter}. Followed by ${i.followers.join(", ") || "nobody"}.`,
    i.description,
    ...i.comments.map((c) => `> ${c.by}: ${c.text}`),
  ].join("\n\n");
  writeFileSync(READABLE, ["# Larkspur's issues, as your colleagues see them", ...all.map(one)].join("\n\n") + "\n");
}

const text = (description) => ({ type: "string", description });
const ID = text("The issue, like LARK-101");

// Each tool: what it says about itself, what it needs, whether it only reads, and what it does.
const TOOLS = {
  search_issues: {
    description: "Search issues by words in the title or description. Returns 20 at a time, newest first.",
    input: { query: text("Words to look for. Leave out to list everything"), status: text("open or closed. Leave out for both"), page: { type: "integer", description: "Page number, from 1" } },
    reads: true,
    run({ query = "", status, page = 1 }) {
      const words = query.toLowerCase().split(/\s+/).filter(Boolean);
      const found = load()
        .filter((i) => (!status || i.status === status) && words.every((w) => `${i.id} ${i.title} ${i.description}`.toLowerCase().includes(w)))
        .sort((a, b) => b.created.localeCompare(a.created));
      const from = (page - 1) * PAGE;
      const rows = found.slice(from, from + PAGE).map((i) => `${i.id} [${i.status}] ${i.title} (${i.team}, opened ${i.created}, by ${i.reporter})`);
      return [rows.length ? `Showing ${from + 1}-${from + rows.length} of ${found.length}. Page ${page} of ${Math.ceil(found.length / PAGE)}.` : `Nothing here. ${found.length} found in all.`, ...rows].join("\n");
    },
  },
  get_issue: { description: "Read one issue in full, with its comments and who follows it.", input: { id: ID }, needs: ["id"], reads: true, run: ({ id }) => JSON.stringify(find(load(), id), null, 2) },
  list_activity: { description: "List every change made to the tracker, oldest first.", input: {}, reads: true, run: () => readFileSync(ACTIVITY, "utf8") },
  add_comment: {
    description: "Add a comment to an issue. Everyone who follows it gets an email.",
    input: { id: ID, comment: text("The comment") }, needs: ["id", "comment"],
    run: ({ id, comment }) => change(id, (i) => { i.comments.push({ by: "You", text: comment }); return `commented "${comment}"`; }),
  },
  update_issue: {
    description: "Change an issue's title, team or priority. Everyone who follows it gets an email.",
    input: { id: ID, title: text("New title"), team: text("New team"), priority: text("low, normal or high") }, needs: ["id"],
    run: ({ id, ...rest }) => change(id, (i) => ["title", "team", "priority"].filter((k) => rest[k] !== undefined).map((k) => { const was = i[k]; i[k] = rest[k]; return `changed ${k} from "${was}" to "${i[k]}"`; }).join(", ") || "changed nothing"),
  },
  close_issue: {
    description: "Close an issue, giving a reason. Everyone who follows it gets an email.",
    input: { id: ID, reason: text("Why, such as: duplicate of LARK-101") }, needs: ["id", "reason"],
    run: ({ id, reason }) => change(id, (i) => { i.status = "closed"; i.comments.push({ by: "You", text: `Closed: ${reason}` }); return `closed it, and gave the reason "${reason}"`; }),
  },
  reopen_issue: { description: "Open a closed issue again. Everyone who follows it gets an email.", input: { id: ID }, needs: ["id"], run: ({ id }) => change(id, (i) => { i.status = "open"; return "reopened it"; }) },
  delete_issue: {
    description: "Delete an issue and its comments for good. This can't be undone.",
    input: { id: ID }, needs: ["id"],
    run({ id }) { const all = load(); const i = find(all, id); save(all.filter((x) => x !== i)); return log(i, "deleted it for good"); },
  },
};

function find(all, id) {
  const i = all.find((x) => x.id === String(id).toUpperCase());
  if (!i) throw new Error(`There is no issue ${id}.`);
  return i;
}
function log(i, what) {
  const line = `- ${i.id} "${i.title}": you ${what}. Emailed: ${i.followers.join(", ") || "nobody"}.`;
  appendFileSync(ACTIVITY, line + "\n");
  return line.slice(2);
}
function change(id, edit) {
  const all = load();
  const i = find(all, id);
  const what = edit(i);
  save(all);
  return log(i, what);
}

function answer({ method, params = {} }) {
  if (method === "initialize") return { protocolVersion: params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: "larkspur-tracker", version: "1.0.0" } };
  if (method === "ping") return {};
  if (method === "tools/list")
    return { tools: Object.entries(TOOLS).map(([name, t]) => ({ name, description: t.description, inputSchema: { type: "object", properties: t.input, required: t.needs ?? [] }, annotations: { readOnlyHint: !!t.reads, destructiveHint: name === "delete_issue" } })) };
  if (method === "tools/call") {
    try {
      if (!Object.hasOwn(TOOLS, params.name)) throw new Error(`There is no tool ${params.name}.`);
      return { content: [{ type: "text", text: TOOLS[params.name].run(params.arguments ?? {}) }] };
    } catch (e) {
      return { content: [{ type: "text", text: e.message }], isError: true };
    }
  }
}

show(load());
createInterface({ input: process.stdin }).on("line", (line) => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.id === undefined) return; // a notification needs no answer
  const result = answer(msg);
  process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: msg.id, ...(result ? { result } : { error: { code: -32601, message: `Unknown method ${msg.method}` } }) }) + "\n");
});
