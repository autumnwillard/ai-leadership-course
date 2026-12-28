/** "Write the rule for switching it off" (P5.6). Two rules at most, played over the first 20 working days after launch. */
export type When = "vague" | "thumbs" | "harm" | "ten" | "weekly";
export type Who = "team" | "sam" | "raj";
export type Off = "all" | "part";
export type Speed = "review" | "soon" | "day";
export type Rule = { when: When | null; who: Who; off: Off; speed: Speed };

export const WHEN: Record<When, string> = {
  vague: "the quality of the answers is no longer good enough for customers",
  thumbs: "one customer gives any of the assistant's answers a thumbs down",
  harm: "one answer makes a customer send something by mistake",
  ten: "ten customers write in to complain about answers in the same month",
  weekly: "Sam reads 40 answers in a week and fewer than 90% pass",
};
export const WHO: Record<Who, string> = { team: "the team", sam: "Sam", raj: "Raj" };
export const OFF: Record<Off, string> = { all: "the whole assistant", part: "only the type that went wrong" };
export const SPEED: Record<Speed, string> = { review: "after the monthly review", soon: "as soon as possible", day: "the same day" };

export const DRAFT: Rule = { when: "vague", who: "team", off: "all", speed: "soon" };

export const DAYS = 20;
/** Setting suggestions start doing harm on this day, and how-to answers on the next one. */
const HARM = 8;
const RENAME = 13;
const COUNTS: Record<number, number> = { 5: 38, 10: 36, 15: 34, 20: 28 };
/** Working days lost to each weak part of a rule. */
const ARGUE = 8;
const WAIT: Record<Speed, number> = { day: 0, soon: 4, review: DAYS };
const NOBODY = 3;

type Part = "howto" | "suggest";
const NAME: Record<Part, string> = { howto: "how-to answers", suggest: "setting suggestions" };
/** lost: switched off although it was working. */
export type Cell = "ok" | "bad" | "off" | "lost";
export type Entry = { day: number; tone: "azure" | "amber" | "red" | "teal"; text: string };
export type Run = { lanes: Record<Part, Cell[]>; clinics: number[]; log: Entry[]; won: boolean; problems: string[] };

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Why a rule that has been met still isn't acted on that day. */
function holdUp(r: Rule): string | null {
  if (r.speed === "review") return "The rule says to wait for the monthly review, so everything stays on until then.";
  if (r.who === "team") return "The rule says the team switches it off. Everyone thinks somebody else has done it.";
  if (r.speed === "soon") return `The rule says “as soon as possible”. ${WHO[r.who]} has other work to finish first.`;
  return null;
}

export function play(rules: Rule[]): Run {
  const on: Record<Part, boolean> = { howto: true, suggest: true };
  const lanes: Run["lanes"] = { howto: [], suggest: [] };
  const clinics: number[] = [];
  const log: Entry[] = [];
  const due: { day: number; rule: Rule; wrong: Part[] }[] = [];
  let hit = 0;
  let tooMuch: Rule | null = null;

  for (let day = 1; day <= DAYS; day++) {
    const say = (tone: Entry["tone"], text: string) => log.push({ day, tone, text });
    const anyOn = on.howto || on.suggest;
    lanes.howto.push(on.howto ? (day < RENAME ? "ok" : "bad") : day < RENAME ? "lost" : "off");
    lanes.suggest.push(on.suggest ? (day < HARM ? "ok" : "bad") : day < HARM ? "lost" : "off");
    const harmed = on.suggest && day >= HARM;
    if (harmed) hit++;
    clinics.push(hit);

    // What happens today
    if (day === 2) say("azure", "The assistant uses nine steps to explain something that needs two. The customer still gets it done.");
    if (day === 4) say("azure", "Two how-to answers get a thumbs down. Both were right, but the customers wanted something Larkspur can't do.");
    if (harmed && day === HARM) say("red", "The assistant suggests a setting that texts every client. A clinic accepts it, and 600 people get a message by mistake.");
    if (harmed && day === HARM + 1) say("red", "Another clinic accepts the same suggestion. Until suggestions are off, one more will do the same every day.");
    if (anyOn && day === RENAME) say("amber", "Larkspur renames some menus, but the help articles still use the old names. More answers now send people to the wrong place.");
    if (anyOn && COUNTS[day]) say(COUNTS[day] < 36 ? "amber" : "azure", `Sam reads 40 of this week's answers. ${COUNTS[day]} pass, which is ${(COUNTS[day] / 40) * 100}%.`);

    // Which rules that meets
    for (const rule of rules) {
      const { when } = rule;
      const parts: Part[] | null =
        when === "thumbs" && day === 4 ? ["howto"]
        : (when === "harm" || when === "vague") && harmed && day === HARM ? ["suggest"]
        : when === "ten" && harmed && hit === 10 ? ["suggest"]
        : (when === "weekly" || when === "vague") && anyOn && day === 15 ? ["howto", "suggest"]
        : null;
      if (!parts) continue;
      if (when === "vague") say("amber", day === HARM ? "Is that “no longer good enough”? Sam says yes. Jordan says it was only one answer. The team argues, and nothing is switched off." : "Is that “no longer good enough”? The team argues about this too.");
      else if (holdUp(rule)) say("amber", holdUp(rule)!);
      const wait = (when === "vague" ? ARGUE : 0) + WAIT[rule.speed] + (rule.who === "team" ? NOBODY : 0);
      due.push({ day: day + wait, rule, wrong: parts });
    }

    // What gets switched off at the end of today
    for (const d of due.filter((x) => x.day === day)) {
      if (!d.wrong.some((p) => on[p])) continue; // another rule has already stopped it
      const parts = (d.rule.off === "all" ? (["howto", "suggest"] as Part[]) : d.wrong).filter((p) => on[p]);
      const wasted = parts.filter((p) => day < (p === "howto" ? RENAME : HARM));
      for (const p of parts) on[p] = false;
      if (wasted.length) tooMuch ??= d.rule;
      const who = d.rule.who === "team" ? "Somebody on the team" : WHO[d.rule.who];
      say(wasted.length ? "amber" : "teal", `${who} switches off ${parts.map((p) => NAME[p]).join(" and ")}.${wasted.length ? ` ${wasted.length > 1 ? "Both" : cap(NAME[wasted[0]])} were working fine.` : ""}`);
    }
  }

  const problems: string[] = [];
  const late = (r: Rule) =>
    r.when === "vague" ? "Nobody could say for sure whether your rule had been met."
    : r.speed === "review" ? "Your rule waited for the monthly review."
    : r.who === "team" ? "Your rule didn't name one person, so nobody did it."
    : "“As soon as possible” let other work go first.";
  const rule = (w: When) => rules.find((r) => r.when === w);
  if (hit > 1) {
    const r = rule("harm") ?? rule("vague");
    problems.push(`${hit} clinics texted all their clients by mistake. ${r ? late(r) : rule("ten") ? "Waiting for ten complaints meant waiting for ten clinics." : "None of your rules was about one answer doing this much harm."}`);
  }
  const wrong = lanes.howto.filter((c) => c === "bad").length;
  if (wrong > 15 - RENAME + 1) {
    const r = rule("weekly") ?? rule("vague");
    problems.push(`How-to answers sent people to the wrong menus for ${wrong} days. ${r ? late(r) : "None of your rules noticed that fewer answers were passing each week."}`);
  }
  if (tooMuch) {
    problems.push(`Customers lost help that was working for ${days(lostDays(lanes, DAYS))}. ${tooMuch.when === "thumbs" ? "Your rule switched it off over a thumbs down, although the answers were right." : "Only the setting suggestions had gone wrong, but your rule switched off everything."}`);
  }
  return { lanes, clinics, log, problems, won: problems.length === 0 };
}

export const lostDays = (lanes: Run["lanes"], upTo: number) =>
  lanes.howto.slice(0, upTo).filter((c, i) => c === "lost" || lanes.suggest[i] === "lost").length;

export const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;

export const dayName = (day: number) => `Week ${Math.ceil(day / 5)}, ${["Mon", "Tue", "Wed", "Thu", "Fri"][(day - 1) % 5]}`;
