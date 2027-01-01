/** "Save what you corrected" (U2.7). Decide what to keep from two weeks of corrections, then see a new week's page written from it. */
export type NoteId = "headings" | "phone" | "milk" | "cake" | "ben" | "oven";
export type Keep = "same" | "wide" | "out";
export type LabelId = "notes" | "week" | "job";
export type Keeps = Partial<Record<NoteId, Keep>>;

export const NOTES: { id: NoteId; when: string; said: string; wide: string }[] = [
  { id: "headings", when: "Both weeks", said: "Use these four headings: On shift, Deliveries, Special, Jobs.", wide: "Make it neat and easy to read." },
  { id: "ben", when: "Both weeks", said: "Put Ana on the early shift. Ben's on vacation.", wide: "When someone's away, give their shift to Ana." },
  { id: "milk", when: "Both weeks", said: "Say the milk comes on Tuesday at 6:30, not “early”.", wide: "Give the exact time of every delivery." },
  { id: "oven", when: "Two weeks ago", said: "Leave out cleaning the oven. It's being repaired.", wide: "Leave out anything that's being repaired." },
  { id: "cake", when: "Last week", said: "Say that the lemon cake has almonds in it.", wide: "List the allergens in every special." },
  { id: "phone", when: "Last week", said: "Don't put phone numbers on it. Customers can see this page.", wide: "Leave out anything about people." },
];

/** The one line the agent sees before it decides whether to open the instructions. */
export const LABELS: { id: LabelId; text: string }[] = [
  { id: "notes", text: "Notes for the café" },
  { id: "week", text: "Corrections from the last two weeks" },
  { id: "job", text: "How to write the weekly staff page" },
];

export type Line = { text: string; /** What goes wrong because of it, and which note it comes from. */ bad?: string; note?: NoteId };
export type Section = { title: string; lines: Line[] };
export type Page = { opened: boolean; top?: Line; sections: Section[] };

/** This week: Ben is back, Kim is off on Saturday, a flour delivery is new, the oven works, and the grinder goes for repair. */
export function write(keeps: Keeps, label: LabelId): Page {
  const opened = label === "job";
  // Instructions it never opens are the same as no instructions.
  const k = (id: NoteId): Keep => (opened ? (keeps[id] ?? "out") : "out");
  const line = (note: NoteId, good: string, wrong: Partial<Record<Keep, [text: string, bad: string]>>): Line => {
    const w = wrong[k(note)];
    return w ? { text: w[0], bad: w[1], note } : { text: good };
  };

  const shift: Section = {
    title: "On shift",
    lines: [
      line("ben", "Early: Ben. Late: Ana.", { same: ["Early: Ana. Late: Ana.", "Ben is back this week, but he isn't on the page. Ana has been given both shifts."] }),
      line("ben", "Saturday: Omar, because Kim is away.", { wide: ["Saturday: Ana, because Kim is away.", "You'd already arranged for Omar to cover. Ana is off on Saturday."] }),
      line("phone", "Running late? Tell Ana.", {
        out: ["Running late? Call Ana on 555-0142.", "This hangs by the counter, so every customer can read Ana's number."],
        wide: ["Running late? Tell someone.", "It left out Ana's name too, so nobody knows who to tell."],
      }),
    ],
  };
  const deliveries: Section = {
    title: "Deliveries",
    lines: [
      line("milk", "Milk: Tuesday, 6:30 am.", { out: ["Milk: Tuesday, early.", "Nobody knows when to come in and open the door."] }),
      line("milk", "Flour: Thursday, 7:15 am.", {
        out: ["Flour: Thursday, early.", "Same again. The driver could be left waiting outside."],
        same: ["Flour: Thursday, early.", "Your note was only about milk, and the flour is new this week."],
      }),
    ],
  };
  const special: Section = {
    title: "Special",
    lines: [
      line("cake", "Pesto roll. Contains nuts, milk and wheat.", {
        out: ["Pesto roll.", "The pesto has nuts in it. Staff can't warn a customer who's allergic."],
        same: ["Pesto roll.", "The pesto has nuts in it, but your note was only about the lemon cake."],
      }),
    ],
  };
  const jobs: Section = {
    title: "Jobs",
    lines: [
      line("oven", "Wednesday: clean the oven.", { same: ["(Nothing about the oven.)", "The oven has been repaired and needs cleaning, but nobody has been asked to."] }),
      line("oven", "Thursday: the coffee grinder goes for repair. Use the spare.", { wide: ["(Nothing about the coffee grinder.)", "It goes for repair on Thursday, and nobody has been told to use the spare."] }),
    ],
  };
  if (k("headings") === "same") return { opened, sections: [shift, deliveries, special, jobs] };
  return {
    opened,
    top: {
      text: "Hello team, here's your week!",
      bad: k("headings") === "wide" ? "It's neat, but it's a new layout again. Staff have to hunt for their shift." : "The headings and the order have changed again. Staff have to hunt for their shift.",
      note: "headings",
    },
    sections: [{ ...special, title: "Tasty things" }, { ...jobs, title: "To do" }, { ...deliveries, title: "Coming in" }, { ...shift, title: "People" }],
  };
}

export const problems = (p: Page): Line[] => [...(p.top ? [p.top] : []), ...p.sections.flatMap((s) => s.lines)].filter((l) => l.bad);
export const won = (p: Page) => p.opened && !problems(p).length;
