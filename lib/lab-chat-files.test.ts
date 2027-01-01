import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test } from "vitest";

// Two labs have a file that's only there to be pasted into a chatbot. Each one has to match the files the terminal version uses.

test("U1.4: before-and-after.txt shows what setup.sh produces", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "u1-4-"));
  try {
    cpSync("labs/u1-4-review-output-fast", dir, { recursive: true, filter: (f) => path.basename(f) !== "work" });
    execFileSync("bash", ["setup.sh"], { cwd: dir });
    const git = (...args: string[]) => execFileSync("git", ["-C", "work", ...args], { cwd: dir, encoding: "utf8" });
    const [intro, ...parts] = readFileSync("labs/u1-4-review-output-fast/before-and-after.txt", "utf8").split(/\n## (?=[\w-]+\.(?:md|csv)\n)/);

    const stats = git("diff", "--numstat").trim().split("\n").map((l) => l.split("\t"));
    expect(parts.map((p) => p.split("\n")[0])).toEqual(stats.map((s) => s[2]));
    for (const [added, removed, file] of stats) expect(intro).toMatch(new RegExp(`^- ${file.replace(".", "\\.")}: ${added} lines? added, ${removed} removed`, "m"));

    const before = git("ls-tree", "--name-only", "HEAD").split("\n");
    for (const part of parts) {
      const [file, , ...lines] = part.trimEnd().split("\n");
      const text = (drop: string) =>
        lines.filter((l) => !l.startsWith(drop)).map((l) => l.slice(5).replace("(blank line)", "") + "\n").join("");
      expect(text("WAS"), file).toBe(readFileSync(path.join(dir, "work", file), "utf8"));
      expect(text("NOW"), file).toBe(before.includes(file) ? git("show", `HEAD:${file}`) : "");
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("U2.5: week-4-counts.md is the export, counted", () => {
  const groups = readFileSync("labs/u2-2-data-analysis/week-4-counts.md", "utf8").split(/\n## Group \d: /).slice(1);
  const accounts = readFileSync("labs/u2-2-data-analysis/usage-export.csv", "utf8").trim().split(/\r?\n/).slice(1).map((l) => l.split(","));
  let all = 0;
  for (const group of groups) {
    const [source, onboarding, created] = group.split("\n")[0].split(", ");
    const counts = [...group.matchAll(/^[\w ]+: (\d+)$/gm)].map((m) => Number(m[1]));
    const mine = accounts.filter((a) => a[2] === source && a[3] === onboarding && (a[1] >= "2026-09-14" ? "created Sep 14 or later" : "created before Sep 14") === created);
    expect(counts, group).toEqual([mine.length, ...["", "0", "1", "2", "3", "4", "5", "6", "7"].map((d) => mine.filter((a) => a[6] === d).length)]);
    all += mine.length;
  }
  expect(all).toBe(accounts.length);
});
