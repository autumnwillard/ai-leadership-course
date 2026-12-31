/** "Host Theo's session" (L1.3). Open the meeting, stop the replay up to twice to ask something, then choose what the team keeps. */
export const STOPS = 2;
/** Everybody on the team apart from Theo. */
export const OTHERS = 4;

/** What a question does to the half hour: gets at the work, or turns it into a show, an argument about AIs, or a test of Theo. */
export type Kind = "work" | "show" | "tools" | "grade";
/** What the team hears that they could use themselves. */
export type Habit = "known" | "covers";
export type OpeningId = "mine" | "star" | "straight";
export type KeepId = Habit | "careful" | "setup";

/** `ease` is how safe Theo feels about telling the team what really happened. */
export const OPENINGS: Record<OpeningId, { say: string; back: string; ease: number }> = {
  star: { say: "Theo's miles ahead of the rest of us with AI, so watch closely.", back: "Theo laughs, a bit nervously, and scrolls past something on the screen.", ease: 0 },
  mine: { say: "I'll go first. Last week I sent Gwen a summary an agent wrote, and it had the wrong month in it. I hadn't opened the file.", back: "Somebody laughs, and Theo does too. “OK, mine's a bit like that.”", ease: 2 },
  straight: { say: "We've only got half an hour, so let's get started. Theo, it's all yours.", back: "Theo shares their screen. Everybody goes quiet.", ease: 1 },
};
export const OPENING_ORDER: OpeningId[] = ["star", "mine", "straight"];

export type Line = { who: "Theo" | "Agent"; text: string };
export type Ask = { ask: string; kind: Kind; says: string; /** What Theo says instead if they don't feel safe yet. */ guarded?: string; habit?: Habit };
export type Scene = { title: string; lines: Line[]; then?: string; asks: [Ask, Ask, Ask] };

export const SCENES: Scene[] = [
  {
    title: "The request",
    lines: [{ who: "Theo", text: "Here's the file of reminders that clinics sent in October and November. Which clinics stopped sending them?" }],
    then: "The agent opens the file and compares the two months. It takes four minutes.",
    asks: [
      { ask: "Which AI is this? I'd have used a different one.", kind: "tools", says: "It's just the one we've all got. Is another one better?” Three people answer at once. “OK, OK." },
      { ask: "What did you know about that file when you sent it?", kind: "work", says: "Only its name, “reminders”. I took that to mean all of them.", guarded: "It's the reminders file. We all use it." },
      { ask: "Four minutes! What else can you get it to do that fast?", kind: "show", says: "Oh, loads. Let me show you the one that writes my release notes." },
    ],
  },
  {
    title: "The answer",
    lines: [{ who: "Agent", text: "212 of your 600 clinics stopped sending reminders in November. I've listed them and made a chart." }],
    then: "Theo puts the chart on a slide for Thursday's planning meeting.",
    asks: [
      { ask: "What did you check before it went on the slide?", kind: "work", says: "Nothing, to be honest. It had a chart, so it looked finished to me.", guarded: "I had a quick look. It seemed fine." },
      { ask: "Can it do that chart in our colors?", kind: "show", says: "Yes! Watch this.” Theo spends the next few minutes on the chart. “There." },
      { ask: "You put it on a slide without checking it?", kind: "grade", says: "I was going to check it later." },
    ],
  },
  {
    title: "It looks odd",
    lines: [{ who: "Theo", text: "Brightpath Clinics is on your list. Are you sure they stopped?" }, { who: "Agent", text: "This file only has text messages in it. If they send reminders by email, I can't see that." }],
    asks: [
      { ask: "Shouldn't you have read the list before you made the slide?", kind: "grade", says: "Yes. I know." },
      { ask: "Would a stronger model have caught that?", kind: "tools", says: "Maybe?” Two people think so, and two are sure it wouldn't. “I don't know." },
      { ask: "What made you stop at that name?", kind: "work", habit: "known", says: "They're our biggest customer, and Sam in Support had talked to them that morning about their reminders. So I knew it was wrong. If I hadn't known one of the names, I'd have used it.", guarded: "I just happened to see it." },
    ],
  },
  {
    title: "The real answer",
    lines: [{ who: "Theo", text: "Here's the file of emails as well. Count again, please." }, { who: "Agent", text: "140 of the 212 had switched from texts to emails. 72 clinics stopped sending reminders." }],
    then: "Theo changes the slide.",
    asks: [
      { ask: "What would you do differently next time?", kind: "work", habit: "covers", says: "I'd ask what's in the file, and what's missing from it, before I asked it to count anything. It could see that some were missing. It only told me when I asked.", guarded: "Be more careful, I suppose." },
      { ask: "Who else saw the wrong number?", kind: "grade", says: "Nobody. It was only a draft.” Theo looks at you. “I fixed it." },
      { ask: "Could you show us how it made the new chart?", kind: "show", says: "Sure.” Theo scrolls back to the chart and makes another one. “It's really quick." },
    ],
  },
];

export type Stop = { scene: number; ask: number };
export type Heard = { says: string; guarded: boolean; habit?: Habit; ease: number };

const clamp = (n: number) => Math.max(0, Math.min(3, n));
/** Everything Theo said at the stops, and how they feel after each one. */
export function hear(opening: OpeningId, stops: Stop[]): Heard[] {
  let ease = OPENINGS[opening].ease;
  return stops.map(({ scene, ask }) => {
    const a = SCENES[scene].asks[ask];
    const guarded = !!a.guarded && ease < 2;
    // A fair question makes the next one easier, even if this answer was careful.
    ease = clamp(ease + (a.kind === "work" ? 1 : a.kind === "grade" ? -2 : 0));
    return { says: guarded ? a.guarded! : a.says, guarded, habit: guarded ? undefined : a.habit, ease };
  });
}
export const easeAfter = (opening: OpeningId, stops: Stop[]) => hear(opening, stops).at(-1)?.ease ?? OPENINGS[opening].ease;

export const KEEPS: Record<KeepId, { title: string; text: string }> = {
  careful: { title: "A reminder to everybody", text: "“Always double-check what AI gives you.”" },
  known: { title: "A line on the checklist for slides", text: "“Before you use a count, find one customer you know well in the list, and see if it's right about them.”" },
  setup: { title: "Theo's setup", text: "“Theo will help everybody set up their agent the same way.”" },
  covers: { title: "A line in the instructions your agents read", text: "“Before you count anything, say what the file covers and what it leaves out.”" },
};
/** You can only keep a habit that somebody has said out loud. */
export function keeps(opening: OpeningId, stops: Stop[]): KeepId[] {
  const habits = hear(opening, stops).map((h) => h.habit);
  return (["careful", "known", "setup", "covers"] as KeepId[]).filter((k) => k === "careful" || k === "setup" || habits.includes(k));
}

export type End = { won: boolean; title: string; text: string; cost: string; /** How many of the other four would show a session next. */ hands: number };

export function end(opening: OpeningId, stops: Stop[], keep: KeepId): End {
  const heard = hear(opening, stops);
  const kinds = stops.map((s) => SCENES[s.scene].asks[s.ask].kind);
  const did = (k: Kind) => kinds.includes(k);
  const learned = heard.some((h) => h.habit);

  if (keep === "known" || keep === "covers") {
    if (did("grade"))
      return { won: false, title: "You got a habit, and lost your next volunteer", text: "The new line is a good one, and people use it. But they also saw Theo being questioned about a mistake they had offered to share. When you ask who'd like to go next, everybody looks at their laptop.", cost: "Keep the questions about the work. If you're worried about how somebody works, talk to them on their own.", hands: 0 };
    const hands = opening === "mine" ? 3 : 2;
    return keep === "known"
      ? { won: true, title: "Somebody else catches a wrong number", text: "Two weeks later, Priya is about to use a list of clinics that cancelled. They look for one they know, and it's on the list by mistake. Priya offers to show that session next. Theo tells you they're glad they did it.", cost: "It only works for people who know some customers. Somebody new to the team will need to ask a colleague for a name.", hands }
      : { won: true, title: "The agents say what's missing", text: "Two weeks later, Dana's agent says that its file leaves out clinics on the free trial, before it counts anything. Dana asks for the right file, and offers to show that session next. Theo tells you they're glad they did it.", cost: "The agent sometimes lists so much that people skim it, and one day it may skip the line. Somebody has to look after it, and that's Theo for now.", hands };
  }
  if (did("grade"))
    return { won: false, title: "It felt like a test", text: "The team remembers that you asked Theo to explain a mistake in front of everybody. Theo is polite about it. Two weeks later, the only session anybody offers is one where everything went right.", cost: "Ask about the work: what they noticed, what they checked, what they'd do next time.", hands: 0 };
  if (learned)
    return { won: false, title: "You heard something useful, and let it go", text: keep === "careful" ? "Theo told everybody what to look for. Then you wrote down “double-check”, which doesn't say what to check or when. Two weeks later, nobody has done anything differently." : "Theo told everybody how they caught the mistake. Then you spent the last ten minutes on settings. Everybody's agent now looks like Theo's, and it would make the same mistake.", cost: "Write down the thing Theo did, in words somebody could follow tomorrow.", hands: 2 };
  if (did("tools"))
    return { won: false, title: "You talked about which AI is best", text: "Everybody had an opinion, and the half hour was gone. The file would have been just as incomplete with any of them. Nobody can say how Theo found the mistake.", cost: "When it turns into a debate about tools, offer to take that up another time and go back to the screen.", hands: 1 };
  if (did("show"))
    return { won: false, title: "Everybody was impressed", text: "Theo showed the team some clever things, and people clapped. Two weeks later they still work the way they did in September. They saw that Theo is good at this. They didn't see how to do it themselves.", cost: "Stop at the moment something looked odd, and ask about that.", hands: 1 };
  if (heard.some((h) => h.guarded))
    return { won: false, title: "It was a polite half hour", text: "Your questions were fair, but Theo gave careful answers. They were the first person on the team to show a mistake, and they didn't know how people would take it.", cost: "It's easier to be honest when somebody else has already gone first, and that somebody can be you.", hands: 1 };
  if (heard.length === 0)
    return { won: false, title: "Everybody watched, and went back to work", text: "Theo went through the whole session, and nobody asked anything. People could see that the number changed. They didn't hear how Theo knew that it was wrong.", cost: "Stop where something looked odd, and ask Theo about it.", hands: 1 };
  return { won: false, title: "You asked about the wrong moment", text: "Theo was honest about how the mistake happened. But nobody asked how they caught it, or what they'd do next time, so there was nothing for the others to copy.", cost: "Use one of your two stops where things look odd, or right at the end.", hands: 2 };
}
