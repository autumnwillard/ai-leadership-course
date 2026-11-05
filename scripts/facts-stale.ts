/**
 * List facts that need re-verification (SPEC §3.5).
 *
 *   npm run facts:stale            # checked more than 60 days ago, or confidence: secondary
 *   npm run facts:stale -- 30      # use a 30-day threshold
 *   npm run facts:stale -- 30 --by-source   # age by the source's publication date instead
 *
 *   npm run facts:stale -- --strict          # exit 1 if anything is listed (to gate a refresh)
 */
import { daysSinceChecked, loadFacts, type Fact } from "../lib/facts";

const args = process.argv.slice(2);
const bySource = args.includes("--by-source");
const strict = args.includes("--strict");
const nArg = args.find((a) => /^\d+$/.test(a));
const maxDays = nArg ? Number(nArg) : 60;

const now = new Date();
const ageOf = (f: Fact) =>
  bySource ? Math.floor((now.getTime() - Date.parse(`${f.date}T00:00:00Z`)) / 86_400_000) : daysSinceChecked(f, now);

async function main() {
  const facts = await loadFacts();
  const flagged = facts
    .map((f) => {
      const age = ageOf(f);
      const reasons = [
        ...(age > maxDays ? [`${age}d old`] : []),
        ...(f.confidence === "secondary" ? ["secondary"] : []),
      ];
      return { f, age, reasons };
    })
    .filter((r) => r.reasons.length > 0)
    .sort((a, b) => b.age - a.age);

  const basis = bySource ? "source date" : "last checked";
  console.log(`${facts.length} facts; threshold ${maxDays} days by ${basis}.`);

  if (flagged.length === 0) {
    console.log("Nothing stale.");
  } else {
    console.log(`${flagged.length} need re-verification:\n`);
    for (const { f, reasons } of flagged) {
      console.log(`- ${f.id} [${reasons.join(", ")}] (${f.confidence}, ${bySource ? f.date : f.checked}; ${f.tags.join(" ")})`);
      console.log(`    ${f.source}`);
    }
    if (strict) process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 2;
});
