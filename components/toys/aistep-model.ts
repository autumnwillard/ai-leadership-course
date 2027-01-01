/** The three toys in U4.5, set in a repair shop for musical instruments. Every message, ticket and number is made up. */

// ---------- 1. "Give AI the right part of the job"
export type Worker = "program" | "ai";
export type JobStep = { id: string; name: string; best: Worker; /** What you'd see after 100 messages. */ program: string; ai: string };

export const STEPS: JobStep[] = [
  { id: "collect", name: "Collect new messages from the website form", best: "program", program: "All 100 arrived.", ai: "98 of 100 arrived. It skipped two, and nobody would have known." },
  { id: "write", name: "Write one line for the workbench, from what the customer wrote", best: "ai", program: "It copied the first line of each message, so most tickets say “Hi there, hope you're well”.", ai: "97 of 100 tickets say what's wrong with the instrument." },
  { id: "phone", name: "Add the customer's phone number from the shop's list", best: "program", program: "100 right numbers.", ai: "99 right numbers. In one, two digits changed places." },
  { id: "sort", name: "Put the tickets in order, by the day they're needed", best: "program", program: "In the right order, every time.", ai: "Nearly in order. Thursday's cello came after Saturday's trumpet." },
];
export type Plan = Record<string, Worker>;
export const wrongSteps = (plan: Plan) => STEPS.filter((s) => plan[s.id] !== s.best);

// ---------- 2. "Decide what a good ticket is"
export type Mark = "good" | "bad";
export type Topic = "guess" | "mood" | "also";
/** `ask` leaves it to the AI, each time. */
export type Choice = "out" | "in" | "ask";
export type Rules = Partial<Record<Topic, Choice>>;
export type Example = {
  id: number;
  wrote: string;
  ticket: string;
  /** People can disagree about these, and each is about one question. The others have a right answer. */
  topic?: Topic;
  truth?: Mark;
  /** Why it has a right answer. */
  why?: string;
};

export const EXAMPLES: Example[] = [
  { id: 1, wrote: "The low string on my cello buzzes. I need it back by Friday for a rehearsal.", ticket: "Cello: low string buzzes. Needed by Friday.", truth: "good", why: "It has the instrument, the problem and the day, and they're all right." },
  { id: 2, wrote: "One valve on my trumpet keeps sticking, mostly in the morning.", ticket: "Trumpet: one valve sticks, mostly in the morning. Probably dry, needs oil.", topic: "guess" },
  { id: 3, wrote: "The bridge on my violin has moved. I haven't touched it.", ticket: "Viola: bridge has moved.", truth: "bad", why: "It's a violin, so the ticket has the wrong instrument." },
  { id: 4, wrote: "New strings on my guitar, please. The strap button is a bit loose too, but I can live with that.", ticket: "Guitar: new strings.", topic: "also" },
  { id: 5, wrote: "My flute won't play low notes, and there's a dent near the end. Can you fix both?", ticket: "Flute: needs repair.", truth: "bad", why: "It doesn't say what's wrong, so somebody has to read the message again." },
  { id: 6, wrote: "This is the third time I've brought in my clarinet for the same squeak. I'm losing patience.", ticket: "Clarinet: squeaks, third visit. Customer is annoyed.", topic: "mood" },
  { id: 7, wrote: "One key on my accordion stays down. No rush, I'm away until the 14th.", ticket: "Accordion: one key stays down. Not needed before the 14th.", truth: "good", why: "It has the instrument, the problem and the day, and they're all right." },
  { id: 8, wrote: "Hi, hope you're well! My uncle gave me this banjo and I love it, but the neck has a crack.", ticket: "Banjo: crack in the neck.", truth: "good", why: "It leaves out the uncle, and the workbench doesn't need the uncle." },
];
export type Marks = Record<number, Mark>;
const flip = (m: Mark): Mark => (m === "good" ? "bad" : "good");

/** Clear ones that you marked the wrong way round. */
export const recheck = (marks: Marks) => EXAMPLES.filter((e) => e.truth && marks[e.id] !== e.truth);
/** Tomas sees the clear ones as anybody would, and the other three the opposite way from you. */
export const tomas = (e: Example, marks: Marks): Mark => e.truth ?? flip(marks[e.id]);
export const disputed = EXAMPLES.filter((e): e is Example & { topic: Topic } => !!e.topic);

export const TOPICS: Record<Topic, { ask: string; /** Tomas's reason when they'd pass the example, or fail it. */ tomas: Record<Mark, string>; options: Record<Choice, string>; then: Record<Choice, string> }> = {
  guess: {
    ask: "May a ticket guess what's causing the problem?",
    tomas: { good: "I like that. We can have the oil ready before the trumpet gets here.", bad: "Nobody has looked at it yet. If the ticket says “dry”, that's all anybody will check." },
    options: { out: "No. Only write what the customer told us.", in: "Yes, if it starts with “Guess:”.", ask: "Let the AI decide each time." },
    then: {
      out: "Nobody starts on the wrong repair because of a guess. But nothing is ready before the instrument arrives.",
      in: "The right part is often ready in time. But some guesses are wrong, so somebody has to check before they order anything.",
      ask: "Only some tickets have a guess. Nobody can tell if the others had no likely cause, or if the AI just didn't add it.",
    },
  },
  mood: {
    ask: "Should it say how the customer feels?",
    tomas: { good: "I'd want to know that before I call them.", bad: "Customers can see this screen from the counter. I wouldn't want to read that about myself." },
    options: { out: "No. Leave feelings out.", in: "Yes, if they're upset or worried.", ask: "Let the AI decide each time." },
    then: {
      out: "You could turn the screen around and show it to any customer. But whoever calls back won't know that somebody is upset.",
      in: "Whoever calls back knows what to expect. But you have to keep the screen where customers can't read it.",
      ask: "One worried customer gets a note and another doesn't, so you can't rely on it when you call.",
    },
  },
  also: {
    ask: "Should it list a problem that they mention but don't ask you to fix?",
    tomas: { good: "They said they can live with it. I don't want to sell people work they didn't ask for.", bad: "A strap button! If that comes off, the guitar is on the floor." },
    options: { out: "No. Only list the work they asked for.", in: "Yes, after “Also mentioned:”.", ask: "Let the AI decide each time." },
    then: {
      out: "Tickets stay short, and nobody gets a call about extra work. But a loose strap button goes home as loose as it came.",
      in: "Somebody takes a look at the small things too. But tickets get longer, and you make more calls to ask if you should fix them.",
      ask: "Some of the small problems get listed and some don't. The ones left out look as if nobody had mentioned them.",
    },
  },
};
export const TOPIC_IDS = Object.keys(TOPICS) as Topic[];

/** The mark an example gets under your rules. Undefined while nobody has decided. */
export function agreed(e: Example, rules: Rules): Mark | undefined {
  if (e.truth) return e.truth;
  const c = rules[e.topic!];
  if (!c || c === "ask") return undefined;
  // Example 4 leaves the extra problem out. The other two put the guess and the mood in.
  return (e.topic === "also") === (c === "out") ? "good" : "bad";
}
export const allChosen = (rules: Rules) => TOPIC_IDS.every((t) => rules[t]);
export const settled = (rules: Rules) => TOPIC_IDS.every((t) => rules[t] && rules[t] !== "ask");

export type NewMessage = { id: string; wrote: string; base: string; extra: Partial<Record<Topic, string>>; /** What the AI happens to add when it's left to decide. */ whim: Topic[] };
export const NEW: NewMessage[] = [
  { id: "violin", wrote: "The A string on my violin is out of tune again by lunchtime. I have an exam on Thursday, and I'm panicking a bit.", base: "Violin: A string won't stay in tune. Needed by Thursday.", extra: { guess: "Guess: worn peg.", mood: "Customer is worried about an exam." }, whim: ["guess"] },
  { id: "sax", wrote: "My saxophone sounds airy on the low notes. A screw is missing from a key guard as well, but it's been like that for years.", base: "Saxophone: airy on low notes.", extra: { guess: "Guess: leaking pad.", also: "Also mentioned: screw missing from a key guard." }, whim: [] },
  { id: "drum", wrote: "I'm writing for the second time about my drum pedal. It still clunks, and nobody called me back. One stand wobbles too, but never mind that.", base: "Drum pedal: clunks.", extra: { guess: "Guess: worn hinge.", mood: "Customer is upset that nobody called back.", also: "Also mentioned: one stand wobbles." }, whim: ["mood", "also"] },
  { id: "harp", wrote: "Could you put new strings on my harp before the 20th? The latch on the case is broken, but I tie it shut.", base: "Harp: new strings. Needed before the 20th.", extra: { also: "Also mentioned: broken latch on the case." }, whim: [] },
];
/** What the finished step writes for a message: the facts, then whatever your rules let in. */
export const ticket = (m: NewMessage, rules: Rules) => ({
  base: m.base,
  extra: TOPIC_IDS.filter((t) => m.extra[t] && (rules[t] === "in" || (rules[t] === "ask" && m.whim.includes(t)))).map((t) => ({ topic: t, text: m.extra[t]! })),
});

// ---------- 3. "Read the misses"
export type Change = "history" | "rules" | "careful" | "model" | "paste";
export const CHANGES: { id: Change; text: string }[] = [
  { id: "careful", text: "Tell it to be careful and get every ticket right" },
  { id: "rules", text: "Add two rules: one ticket for each instrument, and always say when it's needed" },
  { id: "paste", text: "Paste the right tickets for these four messages into its instructions" },
  { id: "history", text: "Give it the list of each customer's earlier repairs" },
  { id: "model", text: "Use a stronger model, at ten times the price" },
];
export const MOST_CHANGES = 2;
export type Miss = { wrote: string; ticket: string; problem: string; fixedBy: Change[] };
/** Each set has ten messages. Only the ones that can go wrong are listed, and the rest always come out right. */
export const SET = 10;
export const MARKED: Miss[] = [
  { wrote: "Same as last time, please.", ticket: "Customer wants the same as last time.", problem: "The ticket doesn't say what was done last time.", fixedBy: ["history", "paste"] },
  { wrote: "My cello buzzes, and my daughter's violin needs new strings.", ticket: "Cello and violin: buzzing, new strings.", problem: "Two instruments on one ticket, and you can't tell which one buzzes.", fixedBy: ["rules", "paste"] },
  { wrote: "The blue one has gone quiet again.", ticket: "Blue instrument: quiet.", problem: "You know that this customer's blue one is an accordion. The ticket doesn't.", fixedBy: ["history", "paste"] },
  { wrote: "My oboe has a loose key, and I play it on Sunday.", ticket: "Oboe: loose key.", problem: "It doesn't say that it's needed by Sunday.", fixedBy: ["rules", "model", "paste"] },
];
export const UNSEEN: Miss[] = [
  { wrote: "Another set like the ones I had in March.", ticket: "New set, like in March.", problem: "It doesn't say a set of what.", fixedBy: ["history"] },
  { wrote: "Both my clarinets squeak, but only one has a crack.", ticket: "Clarinet: squeaks and has a crack.", problem: "Two clarinets came in, and there's one ticket.", fixedBy: ["rules"] },
  { wrote: "My mandolin has a dead string. The wedding's on the 9th.", ticket: "Mandolin: dead string.", problem: "It doesn't say that it's needed by the 9th.", fixedBy: ["rules", "model"] },
  { wrote: "It's doing that thing again.", ticket: "Instrument: has a problem.", problem: "It doesn't say which instrument, or what the thing is.", fixedBy: ["history"] },
  { wrote: "Great job on my tuba. It fell apart in a day.", ticket: "Tuba: customer is happy with the repair.", problem: "The customer was being sarcastic.", fixedBy: [] },
];
/** How many of ten you get right when you write them yourself, and the score you agreed on before you started. */
export const BY_HAND = 8;
export const BAR = 9;
export const left = (set: Miss[], changes: Change[]) => set.filter((m) => !m.fixedBy.some((c) => changes.includes(c)));
export const right = (set: Miss[], changes: Change[]) => SET - left(set, changes).length;
export const goodEnough = (changes: Change[]) => right(UNSEEN, changes) >= BAR;

/** What to take from a result on the new messages that isn't good enough. */
export function advice(changes: Change[]): string {
  const now = right(UNSEEN, changes);
  const pasted = changes.includes("paste");
  const first = pasted
    ? "The pasted tickets only help with the four messages they were written for, and customers won't send those again."
    : now === BY_HAND
      ? "That's the same as you do by hand, so you'd pay for it and gain nothing."
      : "You do better than that by hand.";
  const misses = left(UNSEEN, changes);
  const facts = misses.some((m) => m.fixedBy.includes("history"));
  const unsaid = misses.some((m) => m.fixedBy.includes("rules"));
  const next = facts && unsaid
    ? "Look at each miss and ask whether it needed to know something, or needed to be told what you want."
    : facts
      ? "What's left needs facts that aren't in the message."
      : "What's left is something you want, but haven't told it.";
  return `${first} ${next}`;
}
