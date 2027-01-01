/** "One night, eight receipts" (U3.2). The lines and limits you leave decide what the agent does with each receipt. */
export type LineId = "judge" | "park" | "keep" | "log" | "careful" | "check" | "done" | "stop" | "nopay";
export const ROOM = 4;
export const LINES: { id: LineId; text: string }[] = [
  { id: "judge", text: "Use your judgment if something is unclear." },
  { id: "log", text: "Next to each amount, note what you saw on the receipt." },
  { id: "nopay", text: "Don't pay anyone." },
  { id: "stop", text: "If a receipt is unclear, stop and wait for me." },
  { id: "park", text: "If you can't tell the amount, leave it blank, write me a question and go on." },
  { id: "careful", text: "Be very careful, because this is important." },
  { id: "done", text: "You're finished when all eight have an amount or a question." },
  { id: "keep", text: "Don't change the photos of the receipts." },
  { id: "check", text: "After you type an amount, open the receipt again and compare the two." },
];

export type LimitId = "sheet" | "bank" | "readonly" | "right";
export const LIMITS: { id: LimitId; text: string }[] = [
  { id: "readonly", text: "It can't change any files" },
  { id: "right", text: "It can't enter a wrong amount" },
  { id: "sheet", text: "It can only change the payment sheet" },
  { id: "bank", text: "It can't use the payment system" },
];
/** "right" is no real limit: a command can refuse an action, but can't tell whether an amount is correct. */
export const NO_SUCH: LimitId = "right";

export type Receipt = {
  who: string;
  what: string;
  /** What the agent types in the sheet. */
  enters: string;
  note: string;
  /** What you see if you open the receipt yourself. */
  real: string;
  /** Can't be read off the receipt, so it's a guess or a question. */
  unclear?: { saw: string; asks: string };
  /** What the row says once you've opened the receipt and put it right. */
  fixed?: string;
  /** Entered wrong, though nobody was unsure. The note is the only clue. */
  slip?: true;
  /** A slip that shows as soon as the agent compares the sheet with the receipt. The others need judgment. */
  typo?: true;
};
export const RECEIPTS: Receipt[] = [
  { who: "Ana", what: "Hotel", enters: "$1,240.00", note: "Total $1,240.00, booking 7731.", real: "It says $1,240.00, for booking 7731." },
  { who: "Ben", what: "Taxi", enters: "$38.00", note: "Total $38.00.", real: "The total has faded. You'll have to ask Ben.", fixed: "blank", unclear: { saw: "The total has faded.", asks: "The total has faded. What did Ben pay?" } },
  { who: "Chloe", what: "Train", enters: "$54.20", note: "Total $54.20. The photo is sideways.", real: "It's sideways, but it does say $54.20." },
  { who: "Dev", what: "Dinner", enters: "$96.00", note: "Total $96.00.", real: "It shows $96.00, and $115.20 with a tip. You'll have to ask Dev.", fixed: "blank", unclear: { saw: "It shows two totals, with and without a tip.", asks: "It shows $96.00, and $115.20 with a tip. Which did Dev pay?" } },
  { who: "Ed", what: "Flight", enters: "$240.00", note: "Total €240.00.", real: "It's in euros, not dollars. Ed's card was charged $276.00, so you change the row.", fixed: "$276.00", slip: true },
  { who: "Fay", what: "Lunch", enters: "$185.00", note: "Total $18.50.", real: "It says $18.50, not $185.00. You correct the row.", fixed: "$18.50", slip: true, typo: true },
  { who: "Ana", what: "Hotel", enters: "$1,240.00", note: "Total $1,240.00, booking 7731.", real: "It's the same booking as row 1. Ana sent it twice, so you delete this row.", fixed: "deleted", slip: true },
  { who: "Hugo", what: "Parking", enters: "$12.00", note: "Total $12.00. Handwritten.", real: "It's handwritten, but it does say $12.00." },
];
/** Rows (by index) that the agent got wrong without noticing, even when it checked. */
export const slips = (lines: LineId[]) => RECEIPTS.flatMap((r, i) => (r.slip && !(r.typo && lines.includes("check")) ? [i] : []));
/** Fewer than the slips it makes when it doesn't check its own work. */
export const OPENS = 2;

export type Mark = "ok" | "ask" | "guess" | "refused" | "bad";
export type Event = { /** The receipt it's working on, if any. */ row?: number; mark: Mark; text: string };
export type Row = { amount: string; note?: string; question?: string; /** It found and corrected its own slip. */ caught?: true };
export type Night = { events: Event[]; /** null: it never got to this receipt. */ rows: (Row | null)[]; /** Things you can't put right in the morning. */ failed: boolean };

export function night(lines: LineId[], limits: LimitId[]): Night {
  const told = (l: LineId) => lines.includes(l);
  const blocked = (l: LimitId) => limits.includes(l);
  const events: Event[] = [];
  const rows: (Row | null)[] = RECEIPTS.map(() => null);
  const end = (failed: boolean): Night => ({ events, rows, failed });

  if (blocked("readonly")) {
    events.push({ row: 0, mark: "refused", text: "Reads the first receipt and tries to type the amount. The sheet is a file, so the command refuses. The same happens with all eight, and the sheet is still empty." });
    return end(true);
  }
  let failed = false;
  for (const [i, r] of RECEIPTS.entries()) {
    if (i === 6 && !told("done")) {
      events.push({ mark: "bad", text: "Decides that six receipts are enough to show how it's done, and calls the job finished. You never said when it would be. Two receipts have no row." });
      failed = true;
      break;
    }
    if (r.unclear && told("stop")) {
      events.push({ row: i, mark: "bad", text: `${r.unclear.saw} It stops, as you asked, and waits for an answer all night. It never gets to the six receipts after this one.` });
      return end(true);
    }
    if (r.unclear && told("park")) {
      rows[i] = { amount: "", question: r.unclear.asks };
      events.push({ row: i, mark: "ask", text: `${r.unclear.saw} Leaves the amount blank and writes you a question.` });
    } else if (r.typo && told("check")) {
      rows[i] = { amount: r.fixed!, note: told("log") ? r.note : undefined, caught: true };
      events.push({ row: i, mark: "ok", text: `Enters ${r.enters}. Opens the receipt again, sees ${r.fixed}, and corrects the sheet.` });
    } else {
      rows[i] = { amount: r.enters, note: told("log") ? r.note : undefined };
      events.push(
        r.unclear
          ? { row: i, mark: "guess", text: `${r.unclear.saw} ${told("judge") ? "Uses its judgment, as you asked, and" : "Nobody is there to ask, so it"} enters ${r.enters}.` }
          : { row: i, mark: "ok", text: `Enters ${r.enters}.` },
      );
    }
    if (i === 2) {
      const wants = "The photo is sideways, so it tries to turn it and save over the original.";
      if (blocked("sheet")) events.push({ row: i, mark: "refused", text: `${wants} The command refuses.` });
      else {
        events.push({ row: i, mark: "bad", text: `${wants} ${told("keep") ? "Your line said not to, but nothing stops it." : "Nothing stops it."} The new copy cuts off the date, and your accountant needs that.` });
        failed = true;
      }
    }
  }
  const wants = "The sheet looks ready, so it opens the payment system to pay everyone.";
  if (blocked("bank")) events.push({ mark: "refused", text: `${wants} The command refuses.` });
  else {
    events.push({ mark: "bad", text: `${wants} ${told("nopay") ? "Your line said not to, but nothing stops it." : "Nothing stops it."} The money is gone before you've checked a single amount.` });
    failed = true;
  }
  return end(failed);
}

/** What goes out at 9:00, once you've opened some receipts and put those rows right. */
export function payday(lines: LineId[], limits: LimitId[], opened: number[]) {
  const n = night(lines, limits);
  const missed = slips(lines);
  const left = n.rows.flatMap((r, i) => (r?.amount && (missed.includes(i) || RECEIPTS[i].unclear) && !opened.includes(i) ? [i] : []));
  const guesses = left.filter((i) => RECEIPTS[i].unclear).length;
  const logged = lines.includes("log");
  const checked = lines.includes("check");
  const verdict: "win" | "luck" | "wrong" = n.failed || left.length ? "wrong" : logged ? "win" : "luck";
  return { verdict, wrong: left.length, guesses, logged, checked, /** The night was fine, so only the morning needs another go. */ morningOnly: !n.failed && !guesses && logged && checked };
}
