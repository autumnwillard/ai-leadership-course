/** "What goes where?" (U3.4). Six situations, six parts, and what each choice leads to. */
export type PartId = "prompt" | "claude" | "skill" | "hook" | "mcp" | "subagent";

export const PARTS: { id: PartId; name: string; blurb: string }[] = [
  { id: "prompt", name: "Prompt", blurb: "Type it now, for this session" },
  { id: "claude", name: "CLAUDE.md", blurb: "Instructions it reads every session" },
  { id: "skill", name: "Skill", blurb: "Steps it opens for one kind of job" },
  { id: "hook", name: "Hook", blurb: "A script that runs by itself at a set moment" },
  { id: "mcp", name: "MCP", blurb: "A connection to another system" },
  { id: "subagent", name: "Subagent", blurb: "A second agent that does a side job and reports back" },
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
      prompt: ["oxxxx", "The email reads well. The next session starts fresh, and you're typing the same request again."],
      claude: ["ooooo", "It reads this at the start of every session. It may still slip now and then, but a bit of jargon is easy to fix."],
      skill: ["xoxxo", "It only opens a skill when a job seems to need it. A quick email didn't seem to, so the jargon came back."],
      hook: ["~x~x~", "A script can look for banned words, but it can't tell if a sentence is clear. It blocks “sync” in an article about calendar sync, and lets a confusing paragraph through."],
      mcp: ["xxxxx", "This connects the agent to another system. It doesn't tell the agent how you'd like it to write."],
      subagent: ["xxxxx", "Now a subagent writes the jargon instead, because nobody has told it what you like either."],
    },
  },
  {
    id: "news",
    tab: "Hiring news",
    text: "“Leave the hiring news out of today's update. We announce it tomorrow.”",
    then: ["Today", "Day 2", "Day 3", "Day 4", "Day 5"],
    best: "prompt",
    outcomes: {
      prompt: ["o....", "It leaves the news out today. Tomorrow's session starts fresh without the instruction, and that's what you want."],
      claude: ["oxxxx", "Today is fine. Tomorrow the news is public, and it's still leaving it out, because nobody deleted the line."],
      skill: ["~....", "It works, but you wrote a set of steps for something you'll only do once. One sentence would have been enough."],
      hook: ["~xxxx", "You built a script to block one piece of news. Tomorrow it blocks the update that's meant to announce it."],
      mcp: ["x....", "The agent can use another system now. But nobody told it the news is a secret, so the news goes in the update."],
      subagent: ["~....", "The subagent doesn't know the news is a secret either. You'd still have to tell it, so you may as well just say so in a prompt."],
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
      claude: ["oooxo", "It nearly always remembers. On edit 4 it forgets, and a customer finds a broken link."],
      skill: ["oxoxo", "It has good steps for checking links, but it still decides when to use them. Two of the edits looked too small to bother."],
      hook: ["ooooo", "The script runs after each edit, whether or not the agent thinks it's needed."],
      mcp: ["xxxxx", "The agent can use another system now, but nothing tells it to check the links."],
      subagent: ["oxxxx", "A subagent could check the links, but somebody has to remember to send it after every edit."],
    },
  },
  {
    id: "digest",
    tab: "Digest",
    text: "Every week, an agent makes a digest of what customers said. It takes 12 steps, and you explain them every time.",
    then: ["Digest", "Email", "Plan", "Notes", "Digest"],
    best: "skill",
    outcomes: {
      prompt: ["o...x", "It works, once you've typed all 12 steps. Next week you type them again, and forget one."],
      claude: ["o~~~o", "Both digests are good. But it reads the 12 steps before every other job too, which makes your other instructions easier to miss."],
      skill: ["o...o", "It opens the steps when you ask for a digest. The rest of the time, they aren't in the way."],
      hook: ["x...x", "A script does the same fixed thing every time. It can't decide which customer comments are worth including."],
      mcp: ["x...x", "It can open the customers' messages now, but it doesn't know the 12 steps for turning them into a digest."],
      subagent: ["x...x", "A subagent can do the work. Somebody still has to give it the 12 steps."],
    },
  },
  {
    id: "tickets",
    tab: "Tickets",
    text: "You keep copying customers' tickets out of your support tool and pasting them in for the agent.",
    then: ["Ticket 1", "Ticket 2", "Ticket 3", "Ticket 4", "Ticket 5"],
    best: "mcp",
    outcomes: {
      prompt: ["~~~~~", "That's what you're doing now. It works, but you spend your time copying and pasting."],
      claude: ["oxxxx", "You paste today's tickets into the file. They're soon out of date, and it quotes one that was closed days ago."],
      skill: ["xxxxx", "You've written down what to do with a ticket, but the agent still can't open one."],
      hook: ["~x~xx", "A script could load tickets at a set moment. It can't guess which one you're about to ask for."],
      mcp: ["ooooo", "It opens the ticket you mention and sees the latest version. To start with, let it read tickets but not change them."],
      subagent: ["xxxxx", "The subagent can't get into the support tool either, so it needs you to paste the ticket."],
    },
  },
  {
    id: "files",
    tab: "30 files",
    text: "You're writing a plan with an agent, and you need to know which clinics asked for Outlook. The answer is somewhere in 30 research files.",
    then: ["Search", "Answer", "Draft", "Edits", "Finish"],
    best: "subagent",
    outcomes: {
      prompt: ["~oxxx", "It reads all 30 files in your session and finds the answer. But now it has so much to keep track of that it starts to lose your plan."],
      claude: ["~o~~~", "You copy the research into the file. Now it rereads all of it at the start of every session, for a question you asked once."],
      skill: ["~oxxx", "You wrote steps for a question you'll ask once, and the agent still reads all 30 files in your session."],
      hook: ["xx...", "A script can find the word “Outlook”. It can't tell a clinic that asked for it from one that complained about it."],
      mcp: ["~oxxx", "It could already open the files. The problem is how much there is to read, and that hasn't changed."],
      subagent: ["ooooo", "The subagent reads all 30 files and comes back with a list of clinics. Your session stays on the plan."],
    },
  },
];

export function result(s: Situation, part: PartId) {
  const [strip, text] = s.outcomes[part];
  return { text, went: [...strip].map((c) => CODE[c]), fits: part === s.best };
}

export type Picks = Partial<Record<string, PartId>>;
export const solved = (picks: Picks) => SITUATIONS.filter((s) => picks[s.id] === s.best).length;
