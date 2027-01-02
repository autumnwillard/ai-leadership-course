/** "Find a way to work that suits you" (U1.1). Five ways to use an agent, and which to try first. There's no wrong answer. */
export type WindowId = "app" | "editor" | "t3" | "terminal" | "herdr";
export type Option = { id: WindowId; name: string; what: string; good: string[]; less: string[] };

export const OPTIONS: Option[] = [
  {
    id: "app",
    name: "Claude's desktop app",
    what: "An ordinary window with buttons",
    good: ["There are no commands to learn.", "It shows pages, documents and changes next to the conversation."],
    less: ["Its agent is Claude Code, so you can't add another company's.", "Another program can't start it."],
  },
  {
    id: "editor",
    name: "VS Code",
    what: "A code editor with the agent in a panel",
    good: ["You see your files and the agent's changes in the place where you edit them.", "You can carry on the same conversation in a terminal."],
    less: ["It's made for writing code, so there's a lot on the screen if that's new to you.", "A few of Claude Code's commands only work in a terminal."],
  },
  {
    id: "t3",
    name: "T3 Code",
    what: "One app for several companies' agents",
    good: ["Claude Code, Codex and others are all in one window.", "You can check on them and answer them from your phone, as long as your computer is on."],
    less: ["It's one more program to install and learn.", "It's free, but you need an account for each company's agent."],
  },
  {
    id: "terminal",
    name: "A plain terminal",
    what: "You type a command to start the agent",
    good: ["You get all of Claude Code's features.", "Another program can start the agent for you."],
    less: ["You mostly see text, so you open pages and pictures somewhere else.", "There are some commands to learn."],
  },
  {
    id: "herdr",
    name: "herdr",
    what: "A terminal that keeps track of your agents",
    good: ["Several agents run side by side, and it marks which ones are waiting for you.", "They keep working after you close the window. It runs Claude Code, Codex and others."],
    less: ["You're still working in a terminal, though you can click as well as type.", "It's one more program to install and learn."],
  },
];
export const option = (id: WindowId) => OPTIONS.find((o) => o.id === id)!;

export const QUESTIONS = [
  {
    id: "like",
    ask: "How do you like to work?",
    answers: [
      { id: "click", text: "Clicking in an ordinary window" },
      { id: "type", text: "Typing commands" },
      { id: "files", text: "In a code editor, with my files open" },
    ],
  },
  {
    id: "many",
    ask: "How many jobs will you give agents at once?",
    answers: [
      { id: "one", text: "Usually one" },
      { id: "several", text: "Several" },
    ],
  },
  {
    id: "need",
    ask: "Do you need either of these?",
    answers: [
      { id: "none", text: "No, neither" },
      { id: "companies", text: "Agents from more than one company" },
      { id: "program", text: "A program that starts the agent when I'm not there" },
    ],
  },
] as const;

export type Answers = { like: "click" | "type" | "files"; many: "one" | "several"; need: "none" | "companies" | "program" };
export type Match = { best: WindowId; why: string; also?: WindowId; alsoWhy?: string };

const HOME = { click: "app", type: "terminal", files: "editor" } as const;

export function match({ like, many, need }: Answers): Match {
  if (need === "program") {
    const why = "A program needs a command to start the agent, and this is where you have one.";
    if (like !== "type") return { best: "terminal", why, also: HOME[like], alsoWhy: "For the jobs you do yourself, you can keep working the way you like." };
    return many === "one" ? { best: "terminal", why } : { best: "terminal", why, also: "herdr", alsoWhy: "For the jobs you start yourself, it shows which agents need you." };
  }
  if (need === "companies") {
    if (like === "type") return { best: "herdr", why: "You can keep typing, and have each company's agent in its own part of the same window.", also: "terminal", alsoWhy: "If you only use one agent at a time, you can start each of them here without installing anything else." };
    if (like === "files" && many === "one") return { best: "editor", why: "You can add a panel for each company's agent, and they all work on the files you have open.", also: "t3", alsoWhy: "It's worth it if you get tired of switching between panels." };
    return {
      best: "t3",
      why: many === "several" ? "You can see every job in one list, whichever company's agent is doing it." : "You can choose a different company's agent for each job and stay in the same window.",
      also: HOME[like],
      alsoWhy: like === "click" ? "If you find that you only use Claude, this is simpler." : "It's still the better place to edit the files yourself.",
    };
  }
  if (like === "type") {
    return many === "one"
      ? { best: "terminal", why: "With one job at a time, you don't need anything on top of it." }
      : { best: "herdr", why: "You can see all of your agents at once, and which ones are waiting for an answer.", also: "terminal", alsoWhy: "Claude Code has a screen like this of its own. Type claude agents to try it before you install anything." };
  }
  if (like === "files") {
    return many === "one"
      ? { best: "editor", why: "The agent works next to the files you already have open." }
      : { best: "editor", why: "You can have several conversations open next to your files.", also: "app", alsoWhy: "It lists all of your jobs at the side, which helps once you lose track of the tabs." };
  }
  return many === "one"
    ? { best: "app", why: "You can click your way through everything, and see the result next to the conversation." }
    : { best: "app", why: "It lists all of your jobs at the side of one window.", also: "t3", alsoWhy: "It does this too, and you can add other companies' agents later." };
}
