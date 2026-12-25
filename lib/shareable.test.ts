import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

/**
 * The repo may be shared publicly, so tracked and new files must not carry details of whoever
 * works on it: home-directory paths, or email addresses outside the reserved example domains.
 */
const SKIP = /^package-lock\.json$|\.(ico|png|jpg|svg|woff2?)$|^lib\/shareable\.test\.ts$/;
const HOME_PATH = /(?<![\w@.])(\/home\/|\/Users\/|C:\\Users\\)(?!you\b|me\b)[A-Za-z0-9._-]+/;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const OK_EMAIL = /@(?:[a-z0-9-]+\.)*example(?:\.(?:com|org|net))?$|^noreply@anthropic\.com$/i;

const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"])
  .toString()
  .split("\n")
  .filter((f) => f && !SKIP.test(f));

function scan(find: (line: string) => string[]) {
  return files.flatMap((f) => {
    let text: string;
    try {
      text = readFileSync(f, "utf8");
    } catch {
      return []; // deleted but still in the index
    }
    return text.split("\n").flatMap((line, i) => find(line).map((hit) => `${f}:${i + 1} ${hit}`));
  });
}

describe("safe to share", () => {
  test("no home-directory paths", () => {
    expect(scan((l) => l.match(HOME_PATH)?.slice(0, 1) ?? [])).toEqual([]);
  });

  test("no email addresses outside the example domains", () => {
    expect(scan((l) => (l.match(EMAIL) ?? []).filter((e) => !OK_EMAIL.test(e)))).toEqual([]);
  });
});
