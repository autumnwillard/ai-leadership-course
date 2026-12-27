/** "What goes where?" (U3.3). Six situations, six parts, and what each choice leads to. */
export type PartId = "prompt" | "claude" | "skill" | "hook" | "mcp" | "subagent";

export const PARTS: { id: PartId; name: string; blurb: string }[] = [
  { id: "prompt", name: "Prompt", blurb: "Say it now, once" },
  { id: "claude", name: "CLAUDE.md", blurb: "Notes it reads every session" },
  { id: "skill", name: "Skill", blurb: "Steps it looks up for one kind of job" },
  { id: "hook", name: "Hook", blurb: "A script that runs at a set moment, every time" },
  { id: "mcp", name: "MCP", blurb: "A connection to another system" },
  { id: "subagent", name: "Subagent", blurb: "A helper with its own memory, for a side task" },
];

/** How one moment went: fine, wrong, wasteful, or nothing to do with this. */
export type Went = "ok" | "bad" | "waste" | "none";
const CODE: Record<string, Went> = { o: "ok", x: "bad", "~": "waste", ".": "none" };

type Outcome = [strip: string, text: string];
export type Situation = {
  id: string;
  /** Short name for the tab. */
  tab: string;
  text: string;
  /** Five moments that follow the choice. */
  then: [string, string, string, string, string];
  best: PartId;
  outcomes: Record<PartId, Outcome>;
};

export const SITUATIONS: Situation[] = [
  {
    id: "plain",
    tab: "Plain words",
    text: "“Use plain words, not jargon.” You want this in everything the agent writes for you.",
    then: ["Email", "Article", "Notes", "Reply", "Update"],
    best: "claude",
    outcomes: {
      prompt: ["oxxxx", "The email reads well. Next session it has forgotten, and you're typing the same request again."],
      claude: ["ooooo", "It reads the note before every job. You'll still fix the odd slip, and that's fine for a matter of taste."],
      skill: ["xoxxo", "It opens a skill when a job seems to call for it. A quick email didn't, so the jargon came back."],
      hook: ["~x~x~", "A script can look for banned words. It can't tell whether a sentence is clear, so it blocks “sync” in an article about calendar sync and lets a baffling paragraph through."],
      mcp: ["xxxxx", "There's nothing to connect to. This is a habit, not a place."],
      subagent: ["xxxxx", "Now a helper writes the jargon instead. Nobody has told it what you like, either."],
    },
  },
  {
    id: "news",
    tab: "Hiring news",
    text: "“Leave the hiring news out of today's update. We announce it tomorrow.”",
    then: ["Today", "Day 2", "Day 3", "Day 4", "Day 5"],
    best: "prompt",
    outcomes: {
      prompt: ["o....", "It leaves the news out today. Tomorrow the instruction is gone, which is just what you want."],
      claude: ["oxxxx", "Today is fine. Tomorrow the news is public, and it's still leaving it out, because nobody deleted the line."],
      skill: ["~....", "You wrote a how-to for something you'll do once. One sentence would have done it."],
      hook: ["~xxxx", "You built a script to catch one piece of news. Tomorrow it blocks the update that's meant to announce it."],
      mcp: ["x....", "It can reach another system now. It still doesn't know the news is a secret, so out it goes."],
      subagent: ["~....", "The helper doesn't know about the news either. You'd have to tell it, in a prompt."],
    },
  },
  {
    id: "links",
    tab: "Link check",
    text: "“Check the links after every edit to a help article.” Every edit, however small.",
    then: ["Edit 1", "Edit 2", "Edit 3", "Edit 4", "Edit 5"],
    best: "hook",
    outcomes: {
      prompt: ["oxxxx", "It checks the first one. In the next session, nobody mentions links, so nobody checks them."],
      claude: ["oooxo", "It nearly always remembers. On edit 4 it doesn't, and a customer finds the dead link for you."],
      skill: ["oxoxo", "It knows how to check links well, and it has to decide to. Two edits looked too small to bother."],
      hook: ["ooooo", "The script runs after each edit, whether or not the agent thinks it's needed."],
      mcp: ["xxxxx", "It can reach another system now. Nothing makes it check a link."],
      subagent: ["oxxxx", "A helper could do the checking. Somebody still has to remember to send it, every time."],
    },
  },
  {
    id: "digest",
    tab: "Digest",
    text: "The 12 steps for making the weekly customer digest. You explain them every single week.",
    then: ["Digest", "Email", "Plan", "Notes", "Digest"],
    best: "skill",
    outcomes: {
      prompt: ["o...x", "It works, once you've typed all 12 steps. Next week you type them again, and forget one."],
      claude: ["o~~~o", "Both digests are good. But it reads 12 digest steps before every other job too, and your important notes get harder to spot."],
      skill: ["o...o", "It opens the steps when you ask for a digest, and leaves them closed the rest of the time."],
      hook: ["x...x", "A script runs at a set moment and does one fixed thing. Choosing which customer quotes matter takes judgment."],
      mcp: ["x...x", "It can open the tickets now. It doesn't know what you do with them."],
      subagent: ["x...x", "A helper can do the work. Somebody still has to give it the 12 steps."],
    },
  },
  {
    id: "tickets",
    tab: "Tickets",
    text: "You keep copying tickets out of your support tool and pasting them into the chat.",
    then: ["Ticket 1", "Ticket 2", "Ticket 3", "Ticket 4", "Ticket 5"],
    best: "mcp",
    outcomes: {
      prompt: ["~~~~~", "That's what you're doing now. It works, and you're the one doing the copying."],
      claude: ["oxxxx", "You paste today's tickets into the notes. They're soon out of date, and it quotes one that was closed days ago."],
      skill: ["xxxxx", "It knows exactly how you like a ticket written up. It still can't open one."],
      hook: ["~x~xx", "A script could load tickets at a set moment. It can't guess which one you're about to ask for."],
      mcp: ["ooooo", "It looks up the ticket you mention, as it is right now. Give it read-only access to start with."],
      subagent: ["xxxxx", "The helper can't get into the support tool either, so it needs you to paste the ticket."],
    },
  },
  {
    id: "files",
    tab: "30 files",
    text: "You're writing a plan, and need one fact: which clinics asked for Outlook? It's somewhere in 30 research files.",
    then: ["Search", "Answer", "Draft", "Edits", "Finish"],
    best: "subagent",
    outcomes: {
      prompt: ["~oxxx", "It finds the answer by reading all 30 files into your session. Now it has so much in its head that it loses track of your plan."],
      claude: ["~o~~~", "You copy the research into your notes. It now rereads all of it at the start of every session, for a question you asked once."],
      skill: ["~oxxx", "You wrote a how-to for a question you'll ask once, and all that reading still lands in your session."],
      hook: ["xx...", "A script can find the word “Outlook”. It can't tell a clinic that asked for it from one that complained about it."],
      mcp: ["~oxxx", "It could already open the files. The trouble is how much reading they add to your session."],
      subagent: ["ooooo", "The helper reads all 30 files and comes back with a list of clinics. Your session stays on the plan."],
    },
  },
];

export function result(s: Situation, part: PartId) {
  const [strip, text] = s.outcomes[part];
  return { text, went: [...strip].map((c) => CODE[c]), fits: part === s.best };
}

export type Picks = Partial<Record<string, PartId>>;
export const solved = (picks: Picks) => SITUATIONS.filter((s) => picks[s.id] === s.best).length;
