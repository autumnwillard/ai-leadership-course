// Reads the guide. The other scripts use this one.
import fs from "node:fs";

export const SECTIONS = ["eat", "sleep", "do"];
export const at = (file) => new URL(file, import.meta.url);

/** Every entry in a folder such as "guide/", by name. */
export function entries(folder) {
  const all = {};
  for (const section of SECTIONS) {
    if (!fs.existsSync(at(`${folder}${section}.md`))) continue;
    for (const part of fs.readFileSync(at(`${folder}${section}.md`), "utf8").split(/^## /m).slice(1)) {
      const [name, ...lines] = part.trim().split(/\r?\n/);
      all[name.trim()] = { section, text: lines.join("\n").trim() };
    }
  }
  return all;
}

/** What the layout check complains about. It says nothing about whether an entry is true. */
export function layout() {
  const bad = [];
  const all = Object.entries(entries("guide/"));
  for (const [name, { text }] of all) {
    const missing = ["Open", "Price", "Phone", "Note"].filter((k) => !new RegExp(`^- ${k}: \\S`, "m").test(text));
    if (missing.length) bad.push(`${name}: no ${missing.join(", ")}`);
    if (text.length > 330) bad.push(`${name}: too long`);
  }
  if (all.length < 24) bad.push(`${24 - all.length} of the 24 entries missing`);
  return bad;
}
