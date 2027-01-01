/**
 * What the labs' Claude Code words are called in other agents, for the table on /labs. Every entry comes from
 * the maker's documentation (`docs`), read on CHECKED. Backticks are code.
 */
export const CHECKED = "January 2027";

export const THINGS = [
  { id: "start", label: "Start it in the lab folder" },
  { id: "ask", label: "Have it ask before it changes anything" },
  { id: "plan", label: "Have it plan first" },
  { id: "fresh", label: "Start a new conversation" },
  { id: "context", label: "See how full its context is" },
  { id: "back", label: "Go back a step" },
  { id: "notes", label: "The notes file it reads" },
  { id: "skills", label: "Where a project's skills go" },
] as const;

export type OtherAgent = { name: string; docs: string; does: Record<(typeof THINGS)[number]["id"], string> };

export const OTHER_AGENTS: OtherAgent[] = [
  {
    name: "Claude Code in the desktop app",
    docs: "https://code.claude.com/docs/en/desktop",
    does: {
      start: "In the Code tab, start a new session, choose Local and open the folder",
      ask: "Choose Manual under the message box",
      plan: "Choose Plan under the message box",
      fresh: "New session",
      context: "`/context`",
      back: "Not described in its instructions. Start the lab over if you need to",
      notes: "`CLAUDE.md`, or `AGENTS.md` if there isn't one",
      skills: "`.claude/skills/`",
    },
  },
  {
    name: "Codex",
    docs: "https://learn.chatgpt.com/docs/developer-commands?surface=cli",
    does: {
      start: "`codex`. In the ChatGPT desktop app, choose Codex and open the folder",
      ask: "`/permissions`, then Read Only",
      plan: "`/plan`",
      fresh: "`/new`",
      context: "`/status`",
      back: "Press Esc twice with nothing typed, and edit your last message. The instructions don't say that files change back",
      notes: "`AGENTS.md`",
      skills: "`.agents/skills/`",
    },
  },
  {
    name: "GitHub Copilot CLI",
    docs: "https://docs.github.com/en/copilot/concepts/agents/about-copilot-cli",
    does: {
      start: "`copilot`",
      ask: "It does this unless you've changed it",
      plan: "`/plan`",
      fresh: "`/new`",
      context: "`/context`",
      back: "`/undo`. It lets you choose whether the files go back too",
      notes: "`AGENTS.md` and `CLAUDE.md`",
      skills: "`.github/skills/`, `.agents/skills/` or `.claude/skills/`",
    },
  },
  {
    name: "Grok Build (was Cursor), in a terminal",
    docs: "https://docs.grok.com/build/overview",
    does: {
      start: "`grok`",
      ask: "Put `permission_mode = \"ask\"` under `[ui]` in `~/.grok/config.toml`. The Ask that you reach with Shift+Tab can't change files at all",
      plan: "`/plan`",
      fresh: "`/new`",
      context: "`/context`",
      back: "`/rewind` takes back the conversation. The files stay changed",
      notes: "`AGENTS.md` and `CLAUDE.md`",
      skills: "`.grok/skills/`. It also reads Claude Code's skills",
    },
  },
];
