/** U0.1: six requests to start from, and a second message that fixes a draft. */

export type Part = "need" | "who" | "know" | "ask" | "paste";
export const PARTS: Record<Part, string> = { need: "What I need", who: "Who it's for", know: "What it should know", ask: "Ask me", paste: "Paste it in" };

export type JobId = "email" | "meeting" | "notes" | "week" | "update" | "compare";
/** Anything in [square brackets] is for the learner to replace. */
export type Job = { id: JobId; name: string; request: { part: Part; text: string }[]; checks: { look: string; why: string }[] };

export const JOBS: Job[] = [
  {
    id: "email",
    name: "Answer a hard email",
    request: [
      { part: "need", text: "Write a short, friendly reply to the email below." },
      { part: "who", text: "It's from [who they are, and how you know them]." },
      { part: "know", text: "I want to tell them [your answer, in a few words]. They don't know yet that [the reason, or whatever explains it]." },
      { part: "ask", text: "If something important is missing, ask me first, but no more than two questions." },
      { part: "paste", text: "Their email:\n[paste it here]" },
    ],
    checks: [
      { look: "Anything it promises.", why: "Look for dates and offers that you didn't make. In one of our tests, it told a client that the next training session would go slower. Nobody had said so." },
      { look: "Your answer.", why: "If you're saying no, can they tell by the second sentence?" },
    ],
  },
  {
    id: "meeting",
    name: "Get ready for a meeting",
    request: [
      { part: "need", text: "Help me get ready for a meeting about [what it's about]. Give me three points to make, the questions I'll probably get, and one thing to find out first." },
      { part: "who", text: "I'll be talking to [who, and what they care about most]." },
      { part: "know", text: "I want to come out of it with [the decision or answer you need]. What's happened so far: [a few lines, or your notes]." },
      { part: "ask", text: "If something important is missing, ask me first, but no more than two questions." },
    ],
    checks: [
      { look: "Every number.", why: "It likes to work out new ones from yours, like “up 40%”. Do the sum yourself before you say it out loud." },
      { look: "Reasons you can't back up.", why: "We told it that two people had worked weekends. It added that somebody might leave because of it. That could be true, but you're the one who'd have to defend it." },
    ],
  },
  {
    id: "notes",
    name: "Turn notes into actions",
    request: [
      { part: "need", text: "Make a list of actions from the notes below: who does what, and by when. Under the list, tell me what you weren't sure about." },
      { part: "who", text: "It's for [who will read it]." },
      { part: "know", text: "You should know that [who's who, or anything that was decided later]." },
      { part: "ask", text: "Where the notes don't say who or when, leave a gap and ask me." },
      { part: "paste", text: "My notes:\n[paste them here]" },
    ],
    checks: [
      { look: "Jobs that nobody agreed to do.", why: "Our notes said “we should do a welcome lunch”. Nobody had agreed to organize one, but in 6 of our 8 tests it went on the list as an action." },
      { look: "The names.", why: "Is each job with the person who said they'd do it? You were there, and the AI wasn't." },
    ],
  },
  {
    id: "week",
    name: "Plan my week",
    request: [
      { part: "need", text: "Help me plan my week. Put each job on a day, leave some time free, and tell me what doesn't fit." },
      { part: "who", text: "It's for me. I work [your days and hours]." },
      { part: "know", text: "These can't move: [meetings and appointments]. I need to get these done: [each job, how long it takes, and when it's due]. What matters most is [which one, and why]." },
      { part: "ask", text: "If something important is missing, ask me first, but no more than two questions." },
    ],
    checks: [
      { look: "Your calendar.", why: "Put it next to the plan. Are two things at the same time, and do you get lunch? One of our tests had four hours of slides straight through it." },
      { look: "The hours.", why: "You know which jobs always take longer than you think. Give those more time than it did." },
    ],
  },
  {
    id: "update",
    name: "Write an update",
    request: [
      { part: "need", text: "Turn my points below into an update of no more than 150 words. Put the most important news first, and only use what's in my points." },
      { part: "who", text: "It's for [who will read it]." },
      { part: "know", text: "What they most want to know is [the question they'd ask you]." },
      { part: "ask", text: "If something important is missing, ask me first, but no more than two questions." },
      { part: "paste", text: "My points:\n[paste them here, as rough as they are]" },
    ],
    checks: [
      { look: "The first sentence.", why: "Is that what you'd say if this person stopped you in the hallway?" },
      { look: "How sure it sounds.", why: "“We'll finish on time” and “we'll finish on time if the part comes” are different news. Make sure your “if” is still in there." },
    ],
  },
  {
    id: "compare",
    name: "Compare two things",
    request: [
      { part: "need", text: "Compare the two options below in a short table. Then tell me which one you'd choose, and why." },
      { part: "who", text: "It's for [who decides, and what it's for]." },
      { part: "know", text: "What matters most, in this order: [two or three things]." },
      { part: "ask", text: "Write “doesn't say” where something is missing, and tell me what I should ask them." },
      { part: "paste", text: "Option 1:\n[paste it here]\n\nOption 2:\n[paste it here]" },
    ],
    checks: [
      { look: "The one fact that decides it.", why: "Find it in the original, in their words. You don't have to check the whole table." },
      { look: "The gaps.", why: "It can recommend something before it knows all you asked about. Ask about the gap before you say yes." },
    ],
  },
];

/** What goes on the clipboard: the request without the labels. */
export const requestText = (job: Job) => job.request.map((r) => r.text).join("\n\n");
/** Splits a line into plain text and the [places to fill in]. */
export const pieces = (text: string) => text.split(/(\[[^\]]+\])/).filter(Boolean).map((t) => ({ text: t, blank: t.startsWith("[") }));

/* --- The reply to Ines */

export const EMAIL = "Hi! Is the budget for the summer party still coming today? I'm seeing Paul tomorrow at 2, and he's going to ask me about it. Ines";
export const ASKED = "Write a reply to the email below. The budget isn't ready yet. Keep it short and friendly, and don't sign it.";

export type LineId = "better" | "vague" | "casual" | "date" | "paul";
/** `tells`: something only you know that Ines needs. In the order the lines are sent. */
export const LINES: { id: LineId; text: string; tells?: true }[] = [
  { id: "better", text: "Make it better." },
  { id: "vague", text: "It's too vague." },
  { id: "casual", text: "Ines and I have known each other for years, so make it less formal." },
  { id: "date", text: "Tell Ines when it's coming. I'm waiting for one price, from the caterer, and I'll send the budget by noon on Thursday.", tells: true },
  { id: "paul", text: "Ines needs something to tell Paul. Everything except the food is settled, and it comes to $8,400.", tells: true },
];
export const MOST_LINES = 2;

export type Draft = { reply: string; /** Words that came from you. */ yours?: string[]; /** A promise you never made. */ guess?: string; /** What the AI wrote to you under the reply. */ note?: string };
/**
 * Real answers from one AI model (workhorse tier, December 2026), copied word for word. Every second
 * message went to the same first draft, in its own copy of the conversation. Don't edit the texts.
 */
const DRAFTS: Record<string, Draft> = {
  first: { reply: "Hi Ines,\n\nThe budget isn't ready yet, sorry. I know you're seeing Paul tomorrow at 2, so I'll send you an update before then on where it stands.\n\nThanks for your patience!", guess: "I'll send you an update before then on where it stands." },
  better: { reply: "Hi Ines,\n\nThanks for checking in. The budget isn't ready yet, so please don't count on it today. I'll update you before your 2:00 tomorrow, so you have an answer for Paul.", guess: "I'll update you before your 2:00 tomorrow" },
  vague: { reply: "Hi Ines,\n\nThe budget won't be ready today. I'll send it to you by noon tomorrow (Wednesday), so you have it before you see Paul at 2.\n\nThanks for your patience!", guess: "I'll send it to you by noon tomorrow (Wednesday)", note: "I picked noon, so change it if that's not realistic. If you can't promise the full budget by then, swap the second sentence for: \"By noon tomorrow (Wednesday), I'll send you where it stands and when to expect the final version, so you have an answer for Paul at 2.\"" },
  casual: { reply: "Hey Ines,\n\nBudget's not ready yet, sorry! I know Paul's going to ask you at 2 tomorrow, so I'll fill you in on where it's at before then.", guess: "I'll fill you in on where it's at before then" },
  date: { reply: "Hi Ines,\n\nThe budget will be with you by noon on Thursday. I'm just waiting on one price from the caterer. Sorry it won't be there for your 2:00 with Paul tomorrow, but you can tell him it's coming Thursday.\n\nThanks for your patience!", yours: ["by noon on Thursday", "one price from the caterer"], note: "Thursday noon is after her meeting with Paul. If it would help, you could offer to send her the budget tomorrow morning with the catering line marked as pending." },
  paul: { reply: "Hi Ines,\n\nThe full budget isn't ready yet, but here's what you can tell Paul: everything except the food is settled, and that comes to $8,400. The food still needs to be added, so the total will be higher.\n\nThanks for your patience!", yours: ["everything except the food is settled", "$8,400"] },
  "better+vague": { reply: "Hi Ines,\n\nThe budget isn't ready yet, so it won't reach you today. I'll email you by noon tomorrow with either the budget or the figures I have so far and what's still missing, so you have something to tell Paul at 2.\n\nThanks for your patience!", guess: "I'll email you by noon tomorrow with either the budget or the figures I have so far", note: "\"Noon tomorrow\" is my suggestion, so change it if that doesn't work for you. If you know what's holding the budget up or when it will be done, tell me and I'll add it." },
  "better+casual": { reply: "Hey Ines,\n\nNo budget yet, sorry! I know Paul's going to ask you about it at 2 tomorrow, so I'll fill you in on where it's at before then so you're not stuck shrugging at him.", guess: "I'll fill you in on where it's at before then" },
  "better+date": { reply: "Hi Ines,\n\nThe budget will be with you by noon on Thursday. I'm just waiting on one price from the caterer.\n\nI know that's after you see Paul tomorrow at 2, sorry about that. If it helps, you can tell him it's only the catering price outstanding and the budget is coming Thursday.\n\nThanks for your patience!", yours: ["by noon on Thursday", "one price from the caterer"], note: "Note for you: Thursday noon is after Ines's meeting with Paul (Wednesday at 2). If she'd find it useful, you could offer her a draft before then, with the catering cost marked as pending." },
  "better+paul": { reply: "Hi Ines,\n\nThe full budget isn't ready yet, but here's what you can tell Paul: everything except the food is settled, and that part comes to $8,400. Food is still to be added, so the total will be higher.\n\nHope it goes well tomorrow!", yours: ["everything except the food is settled", "$8,400"] },
  "vague+casual": { reply: "Hi Ines,\n\nNo budget today, sorry! It's not ready yet. I'll message you by [time] tomorrow with either the budget or where it's got to, so you're not stuck when Paul asks at 2.", guess: "I'll message you by [time] tomorrow" },
  "vague+date": { reply: "Hi Ines,\n\nThe budget won't be ready today. I'm still waiting for one price from the caterer, and I'll send it to you by noon on Thursday.\n\nThat's after you see Paul tomorrow, so you can tell him just that: one catering price to go, and the budget by Thursday noon.\n\nThanks for your patience!", yours: ["by noon on Thursday", "one price from the caterer"] },
  "vague+paul": { reply: "Hi Ines,\n\nThe full budget isn't ready yet, but here's what you can tell Paul: everything except the food is settled, and that comes to $8,400. The food still needs to be added, so the total will be higher.\n\nThanks for your patience!", yours: ["everything except the food is settled", "$8,400"] },
  "casual+date": { reply: "Hey Ines,\n\nNo budget today, sorry! I'm still waiting on one price from the caterer. You'll have it by noon on Thursday. If Paul asks tomorrow, you can tell him just that.\n\nThanks for bearing with me!", yours: ["by noon on Thursday", "one price from the caterer"], note: "Thursday noon is after her 2pm with Paul tomorrow (Wednesday). If it would help her to have something to show him, you could add: \"Want me to send what I have so far before you see him?\"" },
  "casual+paul": { reply: "Hi Ines,\n\nThe budget's not quite done, but here's what you can tell Paul: everything except food is settled, and that part comes to $8,400. Food's still to be added.\n\nHope it goes well tomorrow!", yours: ["everything except food is settled", "$8,400"] },
  "date+paul": { reply: "Hi Ines,\n\nI'm waiting on one price from the caterer, and I'll send you the budget by noon on Thursday.\n\nFor your meeting with Paul tomorrow, you can tell him that everything except the food is settled and comes to $8,400.\n\nThanks for your patience!", yours: ["by noon on Thursday", "one price from the caterer", "everything except the food is settled", "$8,400"] },
};

/** The draft for a second message. With no lines, the first draft. */
export const draftFor = (sent: readonly LineId[]): Draft => DRAFTS[LINES.filter((l) => sent.includes(l.id)).map((l) => l.id).join("+") || "first"];
export const isGood = (sent: readonly LineId[]) => LINES.every((l) => !l.tells || sent.includes(l.id));

/** Splits a reply so that the words from you and the invented promise can be marked. */
export function marked(d: Draft): { text: string; mark?: "yours" | "guess" }[] {
  const spans = [...(d.yours ?? []).map((text) => ({ text, mark: "yours" as const })), ...(d.guess ? [{ text: d.guess, mark: "guess" as const }] : [])]
    .map((s) => ({ ...s, at: d.reply.indexOf(s.text) }))
    .sort((a, b) => a.at - b.at);
  const out: { text: string; mark?: "yours" | "guess" }[] = [];
  let from = 0;
  for (const s of spans) {
    if (s.at > from) out.push({ text: d.reply.slice(from, s.at) });
    out.push({ text: s.text, mark: s.mark });
    from = s.at + s.text.length;
  }
  if (from < d.reply.length) out.push({ text: d.reply.slice(from) });
  return out;
}
