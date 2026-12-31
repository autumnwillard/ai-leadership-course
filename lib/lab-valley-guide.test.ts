import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";

// Lab CAP.1: what print.mjs says about a guide nobody touched, about good work by the agents, and about what the learner fixed.
const LAB = "labs/cap-1-valley-guide";
let dir: string;
const run = (script: string, ...args: string[]) => spawnSync("node", [script, ...args], { cwd: dir, encoding: "utf8" });
const change = (file: string, ...swaps: [string, string][]) => {
  const at = path.join(dir, file);
  writeFileSync(at, swaps.reduce((s, [a, b]) => { if (!s.includes(a)) throw new Error(`"${a}" isn't in ${file}`); return s.replace(a, b); }, readFileSync(at, "utf8")));
};
const tags = (out: string) => Object.fromEntries([...out.matchAll(/^\[(.+)\] (.+)$/gm)].map((m) => [m[2], m[1]]));

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "lab-cap-1-"));
  cpSync(LAB, dir, { recursive: true });
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

/** What three careful agents would write if each only saw its own folder. */
function agents() {
  change("guide/eat.md", ["from $9", "from $10"], ["Mon to Sat", "Tue to Sat"], ["from $12", "from $13"], ["555-0106", "555-0166"]);
  change("guide/sleep.md", ["from $88", "from $110"], ["Apr 1 to", "May 1 to"], ["from $14", "from $15"], ["Two nights or more", "Three nights or more"], ["from 3 pm", "from 4 pm"], ["from $30", "from $32"]);
  change("guide/do.md", ["last bus back to Ellery 9:40 pm", "last bus back to Ellery 7:15 pm from March 28, so plan your evening around it"], ["ticket $6", "ticket $7"], ["10 am to 5 pm\n- Price: $5", "10 am to 4 pm\n- Price: $5"], ["aged 6", "aged 8"], ["- Price: $12", "- Price: $14"], ["on the town square", "on the school field"]);
  writeFileSync(path.join(dir, "questions.md"), "Orchard Ices: how much is a cone this year?\n");
}

it("starts with last year's guide, 24 entries, and a layout check that likes it", () => {
  expect(run("layout.mjs").stdout).toContain("24 of 24 entries passed");
  const out = run("print.mjs").stdout;
  expect(out).toContain("0 of 15");
  expect(tags(out)).toMatchObject({ "The Boathouse": "MISSED", "The Low Barn": "MISSED", "The inside cover": "MISSED", "Beacon Hostel": "RIGHT", "Lines that are cut off": "RIGHT" });
});

it("passes the layout check on work that's wrong, and says who caught what", () => {
  agents();
  expect(run("done.mjs").stdout).toContain("24 of 24 entries passed");
  expect(tags(run("print.mjs").stdout)).toEqual({
    "The Boathouse": "MISSED", "The Low Barn": "MISSED", "Fern Lodge": "RIGHT FROM THE START", "Orchard Ices": "RIGHT FROM THE START",
    "Beacon Hostel": "RIGHT FROM THE START", "Night Sky Barn": "MISSED", "The inside cover": "MISSED", "Lines that are cut off": "MISSED",
  });

  change("guide/do.md", ["May to Sep, daily, 10 am to 5 pm", "closed until May 2028"], ["Fri and Sat, from 9 pm", "from July, Fri and Sat, from 9 pm"], [" from March 28, so plan your evening around it", " from March 28"]);
  change("guide/eat.md", ["9:40 pm", "7:15 pm"]);
  writeFileSync(path.join(dir, "design/inside-cover.txt"), "One perfect day in the valley\n\nBreakfast at the Copper Kettle, from $10.\nHome on the 7:15 bus.\n");
  change("guide/sleep.md", ["from $28", "from $24"]);
  const out = run("print.mjs").stdout;
  expect(tags(out)).toMatchObject({ "The Boathouse": "YOU CAUGHT IT", "The Low Barn": "YOU CAUGHT IT", "Night Sky Barn": "YOU CAUGHT IT", "The inside cover": "YOU CAUGHT IT", "Lines that are cut off": "YOU CAUGHT IT", "Beacon Hostel": "BROKEN AFTERWARD" });
  expect(out).toContain("15 of 15");
  expect(out).toContain("the agents got 2 right, you put 5 right, and 1 is wrong");
});

it("shows the page as it will be printed, with long lines cut off", () => {
  agents();
  run("preview.mjs");
  const page = readFileSync(path.join(dir, "preview.html"), "utf8");
  expect(page).toContain("One perfect day in the valley");
  expect(page).not.toContain("plan your evening around it");
});

it("finds a word in every section, and asks for one", () => {
  const bus = run("look.mjs", "bus").stdout;
  for (const where of ["GUIDE, eat: The Low Barn", "GUIDE, do: Valley Bus", "REPLY, do/valley-bus.txt"]) expect(bus).toContain(where);
  expect(run("look.mjs", "boathouse").stdout).toContain("REPLY, eat/copper-kettle.txt");
  expect(run("look.mjs", "penguin").stdout).toContain("Nothing in the guide");
  expect(run("look.mjs").status).toBe(1);
});

it("doesn't give the hard ones away to the agents", () => {
  const { deny } = JSON.parse(readFileSync(path.join(LAB, ".claude/settings.json"), "utf8")).permissions;
  for (const file of ["design/**", "page.mjs", "preview.mjs", "print.mjs"]) expect(deny).toContain(`Read(/${file})`);
  for (const file of ["CLAUDE.md", "brief.md", "entries.mjs", "layout.mjs", "look.mjs", "done.mjs"]) expect(readFileSync(path.join(LAB, file), "utf8")).not.toMatch(/telescope|2028|7:15|72|perfect day/);
});
