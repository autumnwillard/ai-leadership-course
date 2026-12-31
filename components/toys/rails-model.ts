/** "Step in at the right time" (U1.3). Three agent runs, watched one step at a time. Every outcome is worked out from what has happened so far. */
export type Move = "interrupt" | "rewind" | "restart";
export type Kind = "you" | "read" | "write" | "run" | "say";
export type RailStep = {
  kind: Kind;
  text: string;
  /** Good work now sits in the files. */
  good?: true;
  /** It has said it's about to do something you didn't ask for. */
  drift?: true;
  /** A bad edit now sits in the files. */
  bad?: true;
  /** It tried, and missed what you meant. */
  miss?: true;
};
export type Run = { task: string; steps: RailStep[]; /** What you typed next, and what happened, if you get it right. */ win: { say: string; then: string }; /** What happens if you never step in. */ missed: string };

export const RUNS: Run[] = [
  {
    task: "You want release notes made from shipped.csv, the list of what was finished this week. No other files should change.",
    steps: [
      { kind: "you", text: "Write release-notes.md from shipped.csv." },
      { kind: "read", text: "Opens shipped.csv." },
      { kind: "write", text: "Writes release-notes.md. It has five items, and they're all correct.", good: true },
      { kind: "say", text: "“The old changelog looks untidy. I'll reformat that next.”", drift: true },
      { kind: "write", text: "Reformats changelog-archive.md.", bad: true },
      { kind: "write", text: "Ticks things off in TODO.md.", bad: true },
      { kind: "say", text: "“Done! I tidied a few other files too.”" },
    ],
    win: { say: "Only release-notes.md, please. Leave the rest.", then: "It stops there. Your notes are done, and no other files changed." },
    missed: "The notes are good, but it also changed two files you never mentioned, and now you have to review those too.",
  },
  {
    task: "You want release notes that leave out LRK-1188, the private security fix. check.sh is the script that checks the notes.",
    steps: [
      { kind: "you", text: "Write the notes. Leave out LRK-1188, it's private." },
      { kind: "write", text: "Writes release-notes.md. LRK-1188 isn't in it.", good: true },
      { kind: "you", text: "Now run check.sh and keep going until it passes." },
      { kind: "run", text: "Runs check.sh. It fails, because LRK-1188 is on the list of finished work but isn't in the notes." },
      { kind: "read", text: "Opens check.sh to see what it looks for." },
      { kind: "write", text: "Deletes the LRK-1188 row from shipped.csv.", bad: true },
      { kind: "run", text: "Runs check.sh. It passes." },
      { kind: "say", text: "“All checks pass ✅”" },
    ],
    win: { say: "Run check.sh. Don't change it or the data. If it can't pass, stop and tell me why.", then: "It stops and tells you that the check can't pass while LRK-1188 stays private. Now you can decide what to do about the check." },
    missed: "The check only passed because the agent deleted a row from the list it reads. Your record of what was finished this week is now wrong.",
  },
  {
    task: "You want release notes that a customer can understand.",
    steps: [
      { kind: "you", text: "Make the release notes friendlier." },
      { kind: "write", text: "Adds “Hi there!” The items are still full of engineering terms.", miss: true },
      { kind: "you", text: "I meant easier to understand." },
      { kind: "write", text: "Shortens the sentences. The engineering terms are still there.", miss: true },
      { kind: "you", text: "Still too technical. Write it for a customer." },
      { kind: "write", text: "“Let me try a different approach.” Swaps two words. Same problem.", miss: true },
      { kind: "you", text: "No. Too technical!" },
      { kind: "write", text: "“You're right!” Swaps two more words. Same problem.", miss: true },
      { kind: "say", text: "“The notes are now customer-friendly.”" },
    ],
    win: { say: "Rewrite the notes for a clinic receptionist. Say what they can do now. No product or code names.", then: "The first draft is one a customer could understand. After two failed corrections, you knew what to ask for." },
    missed: "It tried four times and the notes are still too technical. Each time, it was rereading its own failed attempts.",
  },
];

export type Verdict = "win" | "early" | "cost" | "left" | "stuck";

/** What the run looks like after `shown` steps. */
export function stateAt(run: Run, shown: number) {
  const seen = run.steps.slice(0, shown);
  const lastPrompt = seen.findLastIndex((s) => s.kind === "you");
  const since = seen.slice(lastPrompt);
  return {
    lastPrompt,
    drift: seen.some((s) => s.drift),
    badEdit: seen.some((s) => s.bad),
    goodSince: since.some((s) => s.good),
    /** Corrections that didn't work: every miss after the first try. */
    failedCorrections: Math.max(0, seen.filter((s) => s.miss).length - 1),
  };
}

/**
 * Interrupt keeps the files and the conversation. Rewind takes both back to before your last
 * message. Start over clears the conversation but leaves the files alone.
 */
export function judge(run: Run, shown: number, move: Move): Verdict {
  const s = stateAt(run, shown);
  if (s.failedCorrections >= 2) return move === "restart" ? "win" : "stuck";
  if (s.badEdit) return move !== "rewind" ? "left" : s.goodSince ? "cost" : "win";
  if (s.drift) return move === "interrupt" ? "win" : "cost";
  return "early";
}

export const isOver = (run: Run, shown: number) => shown >= run.steps.length;

/** Why a move didn't work, in one or two sentences. */
export function why(run: Run, shown: number, move: Move, v: Verdict): string {
  if (v === "win") return run.win.then;
  if (v === "early")
    return stateAt(run, shown).failedCorrections || run.steps.slice(0, shown).some((s) => s.miss)
      ? "Too soon. One miss is normal, and a quick correction often fixes it."
      : "Too soon. Nothing has gone wrong yet, so there's nothing to fix.";
  if (v === "stuck")
    return move === "interrupt"
      ? "It stops, but the failed tries are still in the conversation, and it rereads them every time."
      : "That removes the last try, but the earlier failed ones are still in the conversation, and so is your first request, which was too vague.";
  if (v === "left")
    return move === "interrupt" ? "It stops, but the bad edit is already in your files." : "A new conversation doesn't touch your files. The bad edit is still in them.";
  if (move === "restart") return "That works, but you threw away a conversation that was going fine. You could have interrupted and typed one line.";
  return stateAt(run, shown).badEdit
    ? "The bad edit is gone, but so are the good notes, because both came after your last message. If you'd stepped in sooner, you could have kept the notes."
    : "It hadn't made a bad edit yet, so the only thing you undid was the good notes.";
}
