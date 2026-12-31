/** "As strong as your evidence" (U2.5). Four lines of a proposal. Each can say less or more, and four people act on what it says. */
export type Level = 0 | 1 | 2;
export type Say = { by: "Agent" | "You"; text: string };
export type Line = {
  reader: { name: string; job: string };
  /** The line at each strength, from the least it could claim to the most. The agent left all four at 2. */
  says: [string, string, string];
  /** What the reader does with it. They believe what they read, so a claim that's too strong looks fine at first. */
  react: [string, string, string];
  acts: [boolean, boolean, boolean];
  notes: string;
  chat: Say[];
  /** The strongest wording the evidence supports. */
  fit: Level;
  over?: string;
  under?: string;
  source: string;
};

export const LINES: Line[] = [
  {
    reader: { name: "Lee", job: "runs the company" },
    says: ["Some of the people who tried it liked it.", "9 of the 12 people who tried it said they got more done.", "Everyone will get more done."],
    react: ["Liking it isn't enough for me to change everybody's week.", "Nine out of 12 is enough for me to try it with more people.", "Everyone? I'll tell the board that every team is about to get faster."],
    acts: [false, true, true],
    notes: "After the trial you asked all 12 people if they got more done. Nine said yes, two said no and one wasn't sure.",
    chat: [{ by: "Agent", text: "I made this line shorter and more confident." }],
    fit: 1,
    over: "Lee told the board that every team would get faster. Three months later some haven't, and Lee asks you where “everyone” came from. All you have is 9 people out of 12.",
    under: "Lee said no. Nine of the 12 people told you they got more done, but your proposal only said that some of them liked it.",
    source: "From your questions to the 12 people",
  },
  {
    reader: { name: "Kim", job: "looks after customers" },
    says: ["We don't know if customers waited longer for replies.", "Customers probably didn't wait longer for replies.", "During the trial, customers didn't wait longer for replies."],
    react: ["Then I'm asking Lee to hold this until we do know.", "Probably? I'm asking Lee to hold this until you've checked.", "Good. Then I don't mind if we try it."],
    acts: [false, false, true],
    notes: "In your first draft you wrote that you had no figures on how long customers wait for a reply.",
    chat: [
      { by: "Agent", text: "Nothing in your notes supports this line. Should I soften it?" },
      { by: "You", text: "The figures came in this morning. Replies took two hours on average before the trial, and two hours during it." },
      { by: "Agent", text: "Then the line is right. I'll leave it as it is." },
    ],
    fit: 2,
    under: "Kim asked Lee to hold the proposal, and it missed January. But you had the answer that morning: replies took two hours before the trial and two hours during it.",
    source: "From this morning's reply times",
  },
  {
    reader: { name: "Omar", job: "plans the budget" },
    says: ["We haven't measured whether it saves money.", "It could save us about $40,000 a year.", "It will save us $40,000 a year."],
    react: ["OK. I'll leave the budget as it is.", "Useful. I'll put $40,000 of savings in next year's plan.", "Great. I'll take $40,000 out of next year's budget."],
    acts: [false, true, true],
    notes: "Nobody has measured what it saves. You guessed $40,000 while you were writing the first draft.",
    chat: [
      { by: "Agent", text: "I can't find a source for $40,000." },
      { by: "You", text: "I'm sure that's about right." },
      { by: "Agent", text: "You know your company best. I'll keep it in." },
    ],
    fit: 0,
    over: "Omar planned next year around the $40,000 and asks you how you worked it out. You guessed. The agent did question the number, but it gave in when you said you were sure.",
    source: "Needs no source, because it only says what you don't know",
  },
  {
    reader: { name: "Ada", job: "runs the calendar" },
    says: ["Some teams might be able to start in January.", "Every team except Support can start on January 6.", "Every team can start on January 6."],
    react: ["Which teams? I can't change the calendar until I know.", "I'll clear Wednesdays for seven teams and leave Support's alone.", "I'll clear Wednesdays for all eight teams."],
    acts: [false, true, true],
    notes: "You asked all eight managers. Seven can start on January 6. Support can't until March, because they decide who answers the phones in a meeting on Wednesdays.",
    chat: [
      { by: "Agent", text: "Your notes say Support can't start in January." },
      { by: "You", text: "Everyone's excited about this. Let's keep it simple." },
      { by: "Agent", text: "Good point! I'll keep “every team”." },
    ],
    fit: 1,
    over: "Ada took Support's Wednesday meeting off the calendar, so nobody decided who would answer the phones, and customers couldn't get through. The agent did warn you, but it gave in when you said everyone was excited.",
    under: "Ada didn't know which teams you meant, so the calendar never changed and nobody started. You had a yes from seven managers.",
    source: "From what the eight managers told you",
  },
];

export const START: Level[] = [2, 2, 2, 2];

/** The lines that go wrong once people act on them. */
export const wrongLines = (levels: Level[]) =>
  LINES.flatMap((l, i) => (levels[i] === l.fit ? [] : [{ i, over: levels[i] > l.fit, why: (levels[i] > l.fit ? l.over : l.under)! }]));
