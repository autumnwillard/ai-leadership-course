import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { reminderText } from "./text.mjs";

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), "utf8"));
const clinics = read("clinics.json");
const texts = read("tomorrow.json").map((a) => ({ to: a.phone, text: reminderText(a, clinics.find((c) => c.id === a.clinic)) }));

const out = new URL("../out/", import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL("texts.json", out), JSON.stringify(texts, null, 2) + "\n");
console.log(`Wrote ${texts.length} texts to out/texts.json`);
