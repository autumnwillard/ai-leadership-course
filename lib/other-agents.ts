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
      start: "Code tab, then New session, Local, and open the folder",
      ask: "Choose Manual under the message box",
      plan: "Choose Plan under the message box",
      fresh: "New session",
      context: "`/context`",
      back: "Not described. Use Start over",
      notes: "`CLAUDE.md`",
      skills: "`.claude/skills/`",
    },
  },
  {
    name: "Codex",
    docs: "https://learn.chatgpt.com/docs/developer-commands?surface=cli",
    does: {
      start: "`codex`, or open the folder in the ChatGPT desktop app and choose Codex",
      ask: "`/permissions`, then read-only",
      plan: "`/plan`",
      fresh: "`/new`",
      context: "`/status`",
      back: "Not described. Use Start over",
      notes: "`AGENTS.md`",
      skills: "`.agents/skills/`",
    },
  },
  {
    name: "GitHub Copilot CLI",
    docs: "https://docs.github.com/en/copilot/concepts/agents/about-copilot-cli",
    does: {
      start: "`copilot`",
      ask: "It does this unless you change it",
      plan: "Shift+Tab until it says plan",
      fresh: "`/new`",
      context: "`/context`",
      back: "`/undo`",
      notes: "`AGENTS.md` and `CLAUDE.md`",
      skills: "`.claude/skills/` or `.agents/skills/`",
    },
  },
  {
    name: "Grok Build (it used to be Cursor)",
    docs: "https://docs.grok.com/build/overview",
    does: {
      start: "`grok`",
      ask: "Shift+Tab until it says Ask",
      plan: "`/plan`",
      fresh: "`/new`",
      context: "`/context`",
      back: "`/rewind` takes back the conversation. The files stay changed",
      notes: "`AGENTS.md` and `CLAUDE.md`",
      skills: "`.agents/skills/`",
    },
  },
];
