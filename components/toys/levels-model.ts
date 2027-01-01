/** "Let customers use it for a week" (P5.1). Set how much the assistant does by itself for six actions, then see what became of its mistakes. */
export type Level = "suggest" | "draft" | "undo" | "report";
export type ActionId = "answer" | "reminders" | "sync" | "message" | "cancel" | "export";
export type Levels = Record<ActionId, Level>;
/** late: too late to take back. extra: customers did work they didn't need to. accepted: still wrong, but approval wouldn't have helped. The rest are fine. */
export type End = "late" | "extra" | "undone" | "caught" | "accepted";
export type Outcome = { end: End; text: string };

export const LEVELS: { value: Level; label: string }[] = [
  { value: "suggest", label: "Suggest" },
  { value: "draft", label: "Draft for approval" },
  { value: "undo", label: "Act with undo" },
  { value: "report", label: "Act and report" },
];

type Action = {
  id: ActionId;
  name: string;
  /** How the summary line refers to it. */
  short: string;
  /** Requests in a week. The assistant gets 1 in 20 wrong. */
  asks: number;
  ends: Record<Level, Outcome>;
  /** What a wrong draft led to when nobody read it. */
  unread?: string;
};

const o = (end: End, text: string): Outcome => ({ end, text });

export const ACTIONS: Action[] = [
  {
    id: "answer",
    name: "Answer a how-to question",
    short: "answers",
    asks: 600,
    ends: {
      suggest: o("extra", "Customers only got a link to a help article, and had to find the answer in it themselves."),
      draft: o("extra", "Customers had to approve all 600 answers before they could read them. They still got the 30 wrong ones, because somebody who has to ask doesn't know the answer either."),
      undo: o("accepted", "30 answers were wrong. Each one linked to its help article, so some customers caught the mistake and some didn't. Undo had nothing to do, because an answer doesn't change a setting."),
      report: o("accepted", "30 answers were wrong. Each one linked to its help article, so some customers caught the mistake and some didn't. Approval wouldn't have helped, because a customer who has to ask doesn't know the answer. You lower this number by testing the answers."),
    },
  },
  {
    id: "reminders",
    name: "Change when reminders go out",
    short: "reminders",
    asks: 60,
    unread: "Patients got their reminders too late and missed appointments.",
    ends: {
      suggest: o("extra", "Customers clicked through the settings themselves, as they do now. A wrong time is easy to switch back, so the assistant could have done more."),
      draft: o("caught", "3 drafts had the wrong time. Customers noticed, and didn't approve them."),
      undo: o("undone", "3 changes were wrong. The assistant showed when the next reminders would go out, so customers noticed and switched them back."),
      report: o("late", "3 changes were wrong. Nobody was asked to look, so nobody noticed until patients had missed their appointments."),
    },
  },
  {
    id: "sync",
    name: "Copy appointments to an outside calendar",
    short: "calendar copies",
    asks: 40,
    unread: "People outside the clinic saw its patients' names.",
    ends: {
      suggest: o("extra", "Customers found the setting and turned it on themselves, as they do now. They could have checked a draft instead."),
      draft: o("caught", "2 drafts had the wrong calendar. Customers noticed, and didn't approve them."),
      undo: o("undone", "2 went to the wrong calendar. Customers noticed and turned it off, but some copies stayed behind and they had to delete those by hand."),
      report: o("late", "2 went to the wrong calendar. Nobody was asked to look, and by the time somebody did, people outside the clinic had seen its patients' names."),
    },
  },
  {
    id: "message",
    name: "Send a message to all of a clinic's clients",
    short: "messages",
    asks: 40,
    unread: "Every client was told the wrong day.",
    ends: {
      suggest: o("extra", "Customers wrote every message themselves, as they do now. With a draft, they'd have had less to write and could still have read it before it went out."),
      draft: o("caught", "2 drafts gave the wrong day. Customers read them, and corrected the day before sending."),
      undo: o("late", "2 messages gave the wrong day. Customers pressed Undo, but clients had already read them."),
      report: o("late", "2 messages gave the wrong day. Clients read them before the customer knew they'd gone out."),
    },
  },
  {
    id: "cancel",
    name: "Cancel appointments",
    short: "cancellations",
    asks: 40,
    unread: "The clients were told straight away that their appointments were off.",
    ends: {
      suggest: o("caught", "The assistant linked to the screen that lists what will be cancelled. 2 links opened the wrong day. Customers saw that from the names, and didn't cancel anything."),
      draft: o("late", "2 drafts had the wrong day. They only said “Cancel 14 appointments?”, so customers couldn't see the mistake and approved them. The clients were told straight away."),
      undo: o("late", "2 were for the wrong day. Customers pressed Undo, but the clients had been told straight away, and some had already made other plans."),
      report: o("late", "2 were for the wrong day. The clients had been told, and some had made other plans, before the customer found out."),
    },
  },
  {
    id: "export",
    name: "Export the client list, with contact details",
    short: "exports",
    asks: 20,
    unread: "The list left the app.",
    ends: {
      suggest: o("caught", "Someone wanted one phone number, and the assistant told them how to export the whole list. They saw that wasn't what they needed. Nothing left the app."),
      draft: o("late", "Someone at a front desk wanted one phone number. The assistant drafted an export of the whole list, and they approved it. Larkspur's own export button wouldn't have let them, because it only works for the account's Owner."),
      undo: o("late", "Someone wanted one phone number and got the whole list as a file. Undo can't bring back a file that has left the app."),
      report: o("late", "Someone wanted one phone number and got the whole list as a file. It had left the app before anyone could check."),
    },
  },
];

/** Gwen's idea: let it do everything. */
export const START: Levels = { answer: "report", reminders: "report", sync: "report", message: "report", cancel: "report", export: "report" };

export const wrong = (a: Action) => a.asks / 20;

/** After approving hundreds of answers, customers approve the drafts that matter without reading them. */
export const tired = (l: Levels) => l.answer === "draft";

export function outcome(a: Action, l: Levels): Outcome {
  if (a.unread && l[a.id] === "draft" && tired(l)) {
    const n = wrong(a);
    return o("late", `${n === 1 ? "1 draft was" : `${n} drafts were`} wrong. Customers were so used to approving answers that they approved ${n === 1 ? "this" : "these"} without reading. ${a.unread}`);
  }
  return a.ends[l[a.id]];
}

export type Week = { levels: Levels; ends: Record<ActionId, Outcome>; late: number; extra: number; won: boolean };

export function runWeek(levels: Levels): Week {
  const ends = Object.fromEntries(ACTIONS.map((a) => [a.id, outcome(a, levels)])) as Week["ends"];
  const sum = (end: End, n: (a: Action) => number) => ACTIONS.reduce((t, a) => t + (ends[a.id].end === end ? n(a) : 0), 0);
  const late = sum("late", wrong);
  const extra = sum("extra", (a) => a.asks);
  return { levels, ends, late, extra, won: !late && !extra };
}

const and = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** The result in a line or two. */
export function summary(w: Week): string {
  if (w.won) return "Every wrong change was caught or undone, and nobody did extra work. 30 wrong answers still reached customers.";
  const names = (end: End) => and(ACTIONS.filter((a) => w.ends[a.id].end === end).map((a) => a.short));
  return [w.late && `Too late to take back: ${names("late")}.`, w.extra && `Extra work for customers: ${names("extra")}.`].filter(Boolean).join(" ");
}
