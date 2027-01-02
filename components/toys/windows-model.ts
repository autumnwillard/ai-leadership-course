/** "Find a way to work that suits you" (U1.1). Six ways to use an agent, and which to try first. There's no wrong answer. */
export type WindowId = "cowork" | "code" | "editor" | "t3" | "terminal" | "herdr";
export type Option = { id: WindowId; name: string; what: string; good: string[]; less: string[] };

export const OPTIONS: Option[] = [
  {
    id: "cowork",
    name: "Chat and Cowork in Claude's app",
    what: "For documents, research and everyday jobs",
    good: ["It makes documents, spreadsheets and slides that you can open and share.", "You can start something at your desk and check on it from your phone."],
    less: ["It isn't Claude Code, and it doesn't use what you've set up there.", "It can only reach the folders on your computer while the app is open."],
  },
  {
    id: "code",
    name: "The Code tab in Claude's app",
    what: "Claude Code, with buttons",
    good: ["There are no commands to learn.", "It shows pages, documents and changes next to the conversation."],
    less: ["It only runs Claude, so you can't add another company's agent.", "Another program can't start it, and some newer features aren't there."],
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
    id: "day",
    ask: "Where do you spend most of your workday?",
    answers: [
      { id: "docs", text: "In documents, email and meetings" },
      { id: "editor", text: "In a code editor, like VS Code" },
      { id: "terminal", text: "In a terminal, typing commands" },
    ],
  },
  {
    id: "help",
    ask: "What do you want help with first?",
    answers: [
      { id: "write", text: "Writing, research or planning" },
      { id: "build", text: "Making a prototype, or changing some code" },
      { id: "auto", text: "Something that should happen without me, like sorting each new customer message" },
    ],
  },
  {
    id: "many",
    ask: "How many things would you have it do at once?",
    answers: [
      { id: "one", text: "One. I'd like to follow along" },
      { id: "few", text: "A few, and I'll check on them" },
    ],
  },
  {
    id: "ai",
    ask: "Which AI do you use?",
    answers: [
      { id: "claude", text: "Just Claude, or none yet" },
      { id: "both", text: "Claude and another one, like ChatGPT" },
    ],
  },
] as const;

export type Answers = { day: "docs" | "editor" | "terminal"; help: "write" | "build" | "auto"; many: "one" | "few"; ai: "claude" | "both" };
export type Match = { best: WindowId; why: string; also?: WindowId; alsoWhy?: string };

export function match({ day, help, many, ai }: Answers): Match {
  if (help === "auto")
    return {
      best: "terminal",
      why: `When a message comes in, a program has to start the agent, and it needs a command to do that.${day === "docs" ? " An engineer can help you set it up." : ""}`,
      also: "cowork",
      alsoWhy: "If it only has to happen at a set time, like every morning, you can schedule it here and skip the commands.",
    };
  if (help === "write")
    return day === "docs"
      ? { best: "cowork", why: "It's made for this kind of work, and you get back a file you can open and share." }
      : {
          best: "cowork",
          why: "It's made for this kind of work, and you get back a file you can open and share.",
          also: day,
          alsoWhy: "If your documents are plain text files in a folder, an agent can work on them here, where you already are.",
        };
  if (day === "docs")
    return ai === "both"
      ? { best: "t3", why: "You can give each job to either company's agent, and you don't have to type commands.", also: "code", alsoWhy: "If you mostly use Claude, start here. It's simpler." }
      : { best: "code", why: many === "one" ? "You say what you want, and see the page change next to the conversation." : "It lists all of your jobs at the side of one window, so you can see how each one is going." };
  if (day === "editor") {
    if (ai === "both" && many === "few") return { best: "t3", why: "You can see every job in one list, whichever company's agent is doing it.", also: "editor", alsoWhy: "It's still the better place to change the files yourself." };
    if (ai === "both") return { best: "editor", why: "You can add a panel for each company's agent, next to the files you have open.", also: "t3", alsoWhy: "It's worth it if you get tired of switching between panels." };
    return many === "one"
      ? { best: "editor", why: "The agent works right next to the files you already have open." }
      : { best: "editor", why: "You can have several conversations open next to your files.", also: "code", alsoWhy: "It lists all of your jobs at the side, which helps once you lose track of the tabs." };
  }
  if (many === "few")
    return {
      best: "herdr",
      why: ai === "both" ? "You can see both companies' agents at once, and which ones are waiting for an answer." : "You can see all of your agents at once, and which ones are waiting for an answer.",
      also: "terminal",
      alsoWhy: "Claude Code has a screen like this of its own. Type claude agents to try it before you install anything.",
    };
  return { best: "terminal", why: ai === "both" ? "You can start either company's agent by typing its name, so there's nothing else to install." : "You're already there, and for one job at a time you don't need anything else." };
}
