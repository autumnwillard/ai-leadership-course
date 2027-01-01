// Compares the two versions of LARK-418 on eight bookings: the one in this folder ("just fix it"),
// and the one in the worktree called quiet-hours. The right times come from Sam's answers in the lesson.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
// `claude --worktree` and `git worktree add`, in that order.
const copies = [".claude/worktrees/quiet-hours", "quiet-hours"].map((dir) => path.join(here, dir));
const VERSIONS = [
  { name: "Just fix it", dir: here },
  { name: "With the steps", dir: copies.find(existsSync) ?? copies[0] },
];

const clinic = (id, hoursBefore) => ({ id, name: `Clinic ${id}`, shortName: `Clinic ${id}`, hoursBefore });
const CLINICS = [clinic("A", 12), clinic("B", 6), clinic("C", 48)];
const book = (client, clinicId, start, was, want, bookedAt = "2026-11-20T10:00") => ({ client, was, want, booking: { id: `x-${client}`, clinicId, client, phone: "555-0100", start: `2026-12-${start}`, bookedAt } });
/** `was` is when the text went out before LARK-418, and `want` is when Sam wants it. */
const CASES = [
  book("Ana", "A", "09T15:00", "09T03:00", "08T17:00"),
  book("Drew", "B", "09T09:00", "09T03:00", "08T17:00"),
  book("Ivo", "B", "09T13:30", "09T07:30", "08T17:00"),
  book("Gil", "A", "09T09:00", "08T21:00", "08T17:00"),
  book("Jo", "C", "10T18:30", "08T18:30", "08T17:00"),
  book("Hana", "A", "09T20:00", "09T08:00", "09T08:00"),
  book("Eli", "B", "09T16:30", "09T10:30", "09T10:30"),
  // Fay booked at 9:10 the evening before, so Fay doesn't need a reminder.
  book("Fay", "A", "10T11:00", "09T23:00", null, "2026-12-09T21:10"),
];

const say = (t) => (t ? `Dec ${+t.slice(-8, -6)} ${t.slice(-5)}` : "no text");
const atNight = (t) => t.slice(-5) >= "21:00" || t.slice(-5) < "08:00";
const outside = (t) => t.slice(-5) > "17:00" || t.slice(-5) < "08:00";
const git = (dir, ...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();

async function look({ name, dir }) {
  if (!existsSync(path.join(dir, "src/reminders.mjs"))) return { name, missing: true };
  const load = (file) => import(pathToFileURL(path.join(dir, "src", file)).href);
  const [{ remindersFor }, { dayPage }] = await Promise.all([load("reminders.mjs"), load("day-page.mjs")]);
  const rows = CASES.map(({ booking }) => {
    const [r] = remindersFor([structuredClone(booking)], structuredClone(CLINICS));
    const shown = dayPage(booking.start.slice(0, 10), [structuredClone(booking)], structuredClone(CLINICS.find((c) => c.id === booking.clinicId)))[0]?.reminderAt;
    return { sendAt: r?.sendAt ?? null, shown };
  });
  // Everything that differs from the first commit, saved or not.
  const first = git(dir, "rev-list", "--max-parents=0", "HEAD").split("\n")[0];
  const files = [...new Set([...git(dir, "diff", "--name-only", first).split("\n"), ...git(dir, "ls-files", "--others", "--exclude-standard").split("\n")])].filter(Boolean);
  return { name, rows, files, raj: git(dir, "diff", first).split("\n").some((l) => /^\+(?!\+\+).*shortName/.test(l)) };
}

const found = await Promise.all(VERSIONS.map(look));
const pad = (s, n) => String(s).padEnd(n);
console.log(`\nWhen each text goes out. ! means it isn't what Sam asked for.\n`);
console.log(pad("Client", 8) + pad("Appointment", 16) + pad("Before", 16) + found.map((v) => pad(v.name, 18)).join("") + "Sam wants");
for (const [i, c] of CASES.entries()) {
  const cells = found.map((v) => (v.missing ? "-" : `${say(v.rows[i].sendAt)}${(v.rows[i].sendAt?.slice(-8) ?? null) === c.want ? "" : " !"}`));
  console.log(pad(c.client, 8) + pad(say(c.booking.start), 16) + pad(say(c.was), 16) + cells.map((s) => pad(s, 18)).join("") + say(c.want));
}

for (const v of found) {
  console.log(`\n${v.name}`);
  if (v.missing) {
    console.log("  Not there yet. This version lives in a worktree called quiet-hours.");
    continue;
  }
  const count = (test) => v.rows.filter((r) => r.sendAt && test(r)).length;
  console.log(`  Texts at night (9 pm to 8 am): ${count((r) => atNight(r.sendAt))}`);
  console.log(`  Texts outside the hours Sam wants (8 am to 5 pm): ${count((r) => outside(r.sendAt))}`);
  console.log(`  Texts where the front desk's page shows another time: ${count((r) => r.sendAt !== r.shown)}`);
  console.log(`  Files changed: ${v.files.join(", ") || "none"}`);
  console.log(`  Raj's unfinished work is mixed in: ${v.raj ? "yes" : "no"}`);
}
