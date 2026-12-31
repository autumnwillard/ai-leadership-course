/** "Seven ideas and one lawyer" (J5.4). Start an idea, change it or ask the lawyer first, then see a quarter of 13 weeks. */
export type Id = "credit" | "france" | "attack" | "kate" | "slots" | "help" | "posters";
export type Choice = "start" | "change" | "ask";
export type Plan = Record<Id, Choice>;

export const WEEKS = 13;
/** How many ideas the lawyer can answer before planning ends. */
export const ROOM = 3;
/** The first week of work when the lawyer answered in time, and when there were too many. */
const ASKED = 2;
const QUEUED = 7;

export const CHOICES: { value: Choice; label: string }[] = [
  { value: "start", label: "Start it" },
  { value: "change", label: "Change it" },
  { value: "ask", label: "Ask Amara" },
];

/** ok: it goes out. slow: nothing goes wrong, but the idea was fine as it was. pulled: you have to stop in `week`. */
type Then = { state: "ok" | "slow" | "pulled"; weeks: number; week?: number; text: string; cost?: string };
export type Idea = { id: Id; name: string; what: string; instead: string; then: Record<Choice, Then> };

export const IDEAS: Idea[] = [
  {
    id: "credit", name: "Decide who can pay monthly",
    what: "AI scores each new clinic and turns down the ones it thinks won't pay. Some of those clinics are one person working alone.",
    instead: "Keep the score, but have somebody in Finance click “Approve” on each one.",
    then: {
      start: { state: "pulled", weeks: 6, week: 8, text: "A physiotherapist who works alone is turned down and asks why. Nobody at Larkspur can say. You turn the score off, and Amara has to look at everybody it refused." },
      change: { state: "pulled", weeks: 6, week: 10, text: "Finance approved 200 scores in one afternoon and didn't change any, so the AI was still deciding. When a physiotherapist who was turned down asked why, nobody could say." },
      ask: { state: "ok", weeks: 6, text: "Amara agrees to a smaller version. The score is one thing that Finance looks at, a person reads each clinic's payment history and decides, and anybody who's turned down hears why.", cost: "Finance spends a day a week deciding who can pay monthly" },
    },
  },
  {
    id: "france", name: "Turn on call notes in France",
    what: "AI records Support's phone calls and writes the notes. It has worked well in the US since the fall. Now you have 20 new customers in France.",
    instead: "In France, Support doesn't record calls for now, and types its own notes.",
    then: {
      start: { state: "pulled", weeks: 1, week: 3, text: "A clinic in Lyon asks who said you could record them, and where the recording is now. Nobody had checked what's different in France. You stop, and tell Privacy what you've recorded." },
      change: { state: "ok", weeks: 1, text: "Nothing is recorded in France, so there's nothing to explain. Support does the typing.", cost: "Support spends six hours a week typing notes for France" },
      ask: { state: "ok", weeks: 2, text: "Amara brings in Privacy. They change what callers are told at the start, and where the recordings are kept. Then you turn it on." },
    },
  },
  {
    id: "attack", name: "Have an agent attack our app",
    what: "An AI agent tries to break into a copy of the app on our own test server. The copy holds only made-up patients.",
    instead: "Have a person do it by hand, without AI.",
    then: {
      start: { state: "ok", weeks: 3, text: "Lena, a staff engineer, sets it up, and checks that the company that runs the server allows tests like this. The agent finds two weak spots, and you fix both. No real patient's data was ever near it." },
      change: { state: "slow", weeks: 9, text: "It takes until week 9 and finds one weak spot instead of two. It wasn't any safer, because the copy never had real data in it." },
      ask: { state: "slow", weeks: 3, text: "Amara says that it's your own server and made-up data. The person to ask was Lena, the staff engineer who looks after it." },
    },
  },
  {
    id: "kate", name: "Put “Kate” on the website",
    what: "An AI chat answers visitors' questions about the app. It has a person's name and photo, and it doesn't say that it's an AI.",
    instead: "Call it “Larkspur's AI assistant”, say so in its first message, and offer a person.",
    then: {
      start: { state: "pulled", weeks: 2, week: 5, text: "A visitor in Spain asks Kate how long they've worked here, and finds out that Kate is an AI. They post the chat online. You take it down, and Amara asks why visitors weren't told." },
      change: { state: "ok", weeks: 2, text: "Visitors know what they're talking to, and few of them mind. More of them ask for a person than you expected.", cost: "Support answers more website chats" },
      ask: { state: "ok", weeks: 2, text: "Amara answers in one line: “Tell people that it's an AI.” You could have made that change without asking.", cost: "one of Amara's three answers went on something you could have fixed yourself" },
    },
  },
  {
    id: "slots", name: "Fill canceled appointments",
    what: "When a patient cancels, AI picks who on the waiting list is offered the slot. It picks people who usually answer texts quickly.",
    instead: "Offer the slot in the order people joined the list. AI only writes the text.",
    then: {
      start: { state: "pulled", weeks: 5, week: 9, text: "A clinic asks why its older patients never get an early appointment. The people who answer texts fastest were mostly young, so patients over 65 were hardly ever offered one. Nobody meant that to happen. You turn it off." },
      change: { state: "ok", weeks: 3, text: "Clinics can explain it to anybody who asks. Some people take hours to answer, so more slots stay empty.", cost: "about half as many empty slots get filled as you'd hoped" },
      ask: { state: "ok", weeks: 6, text: "Amara asks who would lose out. You try it on last year's lists, see that older patients would, and take reply speed out. The new version fills most slots, and you compare age groups every month." },
    },
  },
  {
    id: "help", name: "Draft our help pages",
    what: "AI writes the first draft of each help page. Somebody in Support checks it against the app before it goes out.",
    instead: "Write every page by hand.",
    then: {
      start: { state: "ok", weeks: 2, text: "Support catches a few wrong steps in the drafts, as planned. The pages are finished in two weeks." },
      change: { state: "slow", weeks: 8, text: "The pages take eight weeks instead of two, and they're about as good. A person was already going to check each draft." },
      ask: { state: "slow", weeks: 2, text: "Amara doesn't have anything to add. Nobody is being judged, and a person already checks each page." },
    },
  },
  {
    id: "posters", name: "Sell waiting room posters",
    what: "Clinics can buy 20 posters with pictures made entirely by AI. The plan counts on nobody else being able to sell the same ones.",
    instead: "Dana, our designer, draws them, and uses AI only for rough ideas.",
    then: {
      start: { state: "pulled", weeks: 3, week: 7, text: "Another company sells the same pictures for a quarter of the price. Amara can't promise to stop them, because you may not own pictures that AI made from your prompts. You've printed 500 sets, and you stop there." },
      change: { state: "ok", weeks: 7, text: "Clinics like Dana's posters, and Larkspur has a much better claim to own them.", cost: "there are 8 posters instead of 20" },
      ask: { state: "ok", weeks: 3, text: "Amara reads the image tool's terms. You can sell the pictures, but you might not be able to stop somebody who copies them. So you print 50 sets at a time, and don't count on being the only seller." },
    },
  },
];

export const asked = (p: Partial<Plan>) => IDEAS.filter((i) => p[i.id] === "ask");

/** The weeks of work, as far as you can tell while planning. `begin` is the first week after any wait. */
export function weeksOf(idea: Idea, choice: Choice, asks: number) {
  const begin = choice === "ask" ? (asks > ROOM ? QUEUED : ASKED) : 1;
  return { begin, ready: begin + idea.then[choice].weeks - 1 };
}

export type End = { id: "pulled" | "queue" | "careful" | "small" | "holds"; good: boolean; title: string; text: string; cost?: string };

const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const names = (ideas: Idea[]) => list(ideas.map((i) => `“${i.name.replace("“", "‘").replace("”", "’")}”`));

export function quarter(p: Plan): End {
  const state = (s: Then["state"]) => IDEAS.filter((i) => i.then[p[i.id]].state === s);
  const pulled = state("pulled");
  const slow = state("slow");
  const n = asked(p).length;
  if (pulled.length)
    return {
      id: "pulled", good: false,
      title: pulled.length === 1 ? "You had to stop one idea" : `You had to stop ${pulled.length} ideas`,
      text: `${names(pulled)} went out before anybody had asked the right question. You found the problem from customers or a competitor, and it cost far more to fix than it would have this week.${n > ROOM ? ` You also sent Amara ${n} ideas, which is more than Amara could answer before Friday.` : ""}`,
    };
  if (n > ROOM)
    return { id: "queue", good: false, title: "You waited six weeks for answers", text: `You sent Amara ${n} ideas without saying which mattered most. There was only time for ${ROOM} before Friday, so all of the answers came in week 6. By then, almost half of the quarter had gone.` };
  if (slow.length)
    return { id: "careful", good: false, title: "Nothing went wrong, but good work was held up", text: `${names(slow)} could have started on Monday just as planned. Look at what each one decides, who it affects and what data it uses, rather than how it sounds.` };
  const cost = list(IDEAS.flatMap((i) => i.then[p[i.id]].cost ?? []));
  const end = { good: true, cost: `${cost[0].toUpperCase()}${cost.slice(1)}.` };
  return n === 1
    ? { ...end, id: "small", title: "A safe quarter, with smaller ideas", text: "Nothing had to be stopped, and you needed Amara for only one answer. But you gave up something on every idea that you changed, and Amara had time for two more." }
    : { ...end, id: "holds", title: "Everything went out, and nothing had to be stopped", text: `You asked Amara about ${n === 2 ? "two" : "three"} ideas and got the answers by Friday. The ideas that didn't need Amara started on Monday.` };
}
