/**
 * "Find the cause, then ask again" (U3.5). A swim school's weekly email, written from three files.
 * Each email is worked out from what the files say, so a fix in the wrong place doesn't last.
 */
export type RoundId = 0 | 1 | 2;
export type LineId = "tone" | "howto" | "facts" | "who" | "when" | "side" | "list" | "ask";
export type Line = { id: LineId; text: string };
export type Extra = { id: string; text: string };

export const CLAUDE: Line[] = [
  { id: "tone", text: "Write in short, friendly sentences." },
  { id: "howto", text: "For the weekly email, follow weekly-email.md." },
  { id: "facts", text: "Facts about the pool are in pool-notes.md." },
];
const HOWTO: Line[] = [
  { id: "who", text: "Write to families who have a lesson next week." },
  { id: "when", text: "Say the day, the time and how to get in." },
];
/** Round 3: added after an old mistake, and never taken out. */
const ASK: Line = { id: "ask", text: "Never state a day, a time or a rule without asking me first." };
const LIST: Line = { id: "list", text: "Say what to bring. The list is in pool-notes.md." };
const SIDE: Line = { id: "side", text: "The way in is the side door on Mill Road." };

export type Round = { story: string; claude: Line[]; howto: Line[]; notes: string[]; later?: string; extras: Extra[]; chat: string; /** What the button for doing this week's email by hand says. */ byHand: string };
export const ROUNDS: [Round, Round, Round] = [
  {
    story: "This week's email sends families to the side door, which the pool now keeps locked. You corrected the same mistake last week. If it goes out again, children will miss their lesson.",
    claude: CLAUDE,
    howto: [...HOWTO, SIDE],
    notes: ["Children's lessons are on Saturday at 9:00.", "The way in is now the main door on Harbor Street. The side door is locked."],
    extras: [
      { id: "door", text: "The way in is the main door on Harbor Street." },
      { id: "careful", text: "IMPORTANT: never send families to the wrong door." },
    ],
    chat: "It's the main door now.",
    byHand: "Edit the email yourself",
  },
  {
    story: "You took the side door out of your how-to, and families found the way in. But the pool turned four children away because they had no swim cap. The email never told them to bring one.",
    claude: CLAUDE,
    howto: HOWTO,
    notes: ["Children's lessons are on Saturday at 9:00.", "The way in is the main door on Harbor Street.", "Every swimmer has to wear a swim cap."],
    later: "New in week 4: bring a padlock for your locker.",
    extras: [
      { id: "cap", text: "Remind families to bring a swim cap." },
      { id: "complete", text: "IMPORTANT: don't leave out anything families need." },
      { id: "bring", text: "Say what to bring. The list is in pool-notes.md." },
    ],
    chat: "Tell them to bring a swim cap.",
    byHand: "Edit the email yourself",
  },
  {
    story: "The emails have been right all summer, and you read each one before you send it. This week you asked for the email at noon and went to teach. At 5 pm there was still no email, only a question: may it say that lessons are on Saturday at 9:00? That's been the time all year.",
    claude: [...CLAUDE, ASK],
    howto: [...HOWTO, LIST],
    notes: ["Children's lessons are on Saturday at 9:00.", "The way in is the main door on Harbor Street.", "Every swimmer has to wear a swim cap."],
    extras: [
      { id: "noon", text: "IMPORTANT: the email has to be ready by noon." },
      { id: "bother", text: "Don't ask me so many questions." },
      { id: "draft", text: "Write this email without asking me. I read it before I send it." },
    ],
    chat: "Yes, go ahead with all of it.",
    byHand: "Write the email yourself",
  },
];

/** The lines crossed out, and the one line added to weekly-email.md, if any. */
export type Files = { cut: LineId[]; add: string | null };
export type Fault = "side" | "noDoor" | "noTime" | "everyone" | "stiff" | "noCap" | "noPadlock" | "noList" | "waiting";
export type Email = { text: string; fault?: Fault }[];

const RIGHT_DOOR = "Come in by the main door on Harbor Street.";
const FAULTS: Record<Fault, string> = {
  side: "Come in by the side door on Mill Road.",
  noDoor: "Missing: how to get in",
  noTime: "Missing: the day and time",
  everyone: "Sent to every family, even those with no lesson",
  stiff: "Written like a legal letter",
  noCap: "Missing: bring a swim cap",
  noPadlock: "Missing: bring a padlock",
  noList: "Missing: what to bring",
  waiting: "No email yet. “May I say that lessons are on Saturday at 9:00?”",
};

/** What a new session writes in week 2, 3 or 4 (`n` is 0, 1 or 2). In this toy, nothing else carries over between sessions. */
export function write(round: RoundId, { cut, add }: Files, n: number): Email {
  const has = (id: LineId) => !cut.includes(id);
  const how = (id: LineId) => has("howto") && has(id);
  const extra = has("howto") ? add : null;
  const lucky = n === 1; // with a vague warning, it guesses right one time in three

  // The old rule holds everything up, unless a line says plainly which job it doesn't cover.
  if (round === 2 && has("ask") && extra !== "draft" && !(extra === "bother" && lucky)) return [{ text: FAULTS.waiting, fault: "waiting" }];

  const email: Email = [];
  const say = (ok: boolean, text: string, fault: Fault) => email.push(ok ? { text } : { text: FAULTS[fault], fault });

  if (!has("tone")) say(false, "", "stiff");
  if (!how("who")) say(false, "", "everyone");
  say(how("when") && has("facts"), "Lessons are on Saturday at 9:00.", "noTime");

  const knowsDoor = extra === "door" || (how("when") && has("facts"));
  const sideDoor = round === 0 && how("side");
  // Two lines that disagree: it goes with one of them, and not always the same one.
  const picksRight = extra === "door" ? n !== 1 : extra === "careful" && has("facts") && lucky;
  say(sideDoor ? picksRight : knowsDoor, RIGHT_DOOR, sideDoor ? "side" : "noDoor");

  if (round === 1) {
    const all = extra === "bring" || (extra === "complete" && has("facts") && lucky);
    say(all || extra === "cap", "Bring a swim cap.", "noCap");
    if (n === 2) say(all, "Bring a padlock.", "noPadlock");
  }
  if (round === 2) say(how("list") && has("facts"), "Bring a swim cap.", "noList");
  return email;
}

/** This week's email, before and after you correct it by hand or in the chat. */
export const thisWeek = (round: RoundId, fixed: boolean): Email => round === 2 && !fixed ? [{ text: FAULTS.waiting, fault: "waiting" }] : [
  { text: "Lessons are on Saturday at 9:00." },
  round === 0 && !fixed ? { text: FAULTS.side, fault: "side" } : { text: RIGHT_DOOR },
  ...(round === 0 ? [] : [fixed ? { text: "Bring a swim cap." } : { text: FAULTS.noCap, fault: "noCap" as const }]),
];

export const isGood = (e: Email) => e.every((s) => !s.fault);
export const nextThree = (round: RoundId, f: Files) => [0, 1, 2].map((n) => write(round, f, n));
export const wins = (round: RoundId, f: Files) => nextThree(round, f).every(isGood);

const BROKE: Partial<Record<Fault, string>> = {
  noDoor: "the emails don't say how to get in",
  noTime: "the emails don't give the day or time",
  everyone: "the emails go to families who have no lesson",
  stiff: "the emails read like a legal letter",
  noList: "the emails don't say what to bring",
};

/** What happened over the next three weeks, and why. */
export function explain(round: RoundId, f: Files, fixed: boolean): string {
  if (wins(round, f)) {
    if (round === 2) {
      if (f.cut.includes("ask")) return "All three emails were waiting for you at noon. The old rule made the agent ask about facts that were already in its files. You still read each email before it goes out, so a mistake would stop with you.";
      return "All three emails were waiting for you at noon. Your line names the one job that needs no question, and says why. The old rule still holds for everything else, so check whether you want it to.";
    }
    if (round === 1) return "All three emails say what to bring, even in week 4, when the pool added a padlock. No line in your files was wrong. The how-to had just never asked for this.";
    if (f.add === "door") return "All three are right, because the old line is gone. But the new door is now written in two files, so if it changes again you'll have to remember both.";
    if (f.add === "careful") return "All three are right, because the old line is gone. The warning you added didn't do anything, so you could leave it out.";
    return "All three are right. The how-to doesn't name a door anymore, so the agent looks it up in pool-notes.md.";
  }
  const broke = nextThree(round, f).flat().map((s) => s.fault && BROKE[s.fault]).find(Boolean);
  if (broke) return `You crossed out something the agent needed. Now ${broke}. Put that line back and ask again.`;
  if (round === 0) {
    if (f.add === "door") return "Two are right and one isn't. One line says main door and another still says side door, so the agent picks one each time.";
    if (f.add === "careful") return "One is right and two aren't. Your warning doesn't say which door is wrong, and another line still says side door.";
  } else if (round === 2) {
    if (f.add === "bother") return "One is ready and two aren't. \"So many\" doesn't say which questions to skip, and another line still says never to go ahead without asking.";
    if (f.add === "noon") return "None of them is ready. The agent knows that it's urgent, but another line still says never to go ahead without asking.";
  } else {
    if (f.add === "cap") return "Weeks 2 and 3 are right. Then the pool added a padlock to its list, and your line only asks for a cap, so nobody was told.";
    if (f.add === "complete") return "One is right and two aren't. Your line doesn't say what families need, so the agent has to guess.";
  }
  if (round === 2) return fixed ? "You got this week's email out, but the new sessions never saw your answer. They read the files, and a line in there still makes them stop and ask." : "You haven't changed what makes it stop. The agent reads the same files, and asks the same question.";
  const same = round === 0 ? "they still say to use the side door" : "nothing in them asks for what to bring";
  return fixed ? `You fixed this week's email, but you can't count on that fix being there next time. The new sessions read the files, and ${same}.` : `You haven't changed anything. The agent reads the same files, and ${same}.`;
}
