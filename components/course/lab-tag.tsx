import type { LabMeta } from "@/lib/content";

// CSS mask glyphs, not lucide-react: /map shows one per lab lesson (globals.css).
const TAGS = {
  terminal: { code: "T", word: "Terminal", icon: "glyph-square-terminal", cls: "text-where-t" },
  chat: { code: "C", word: "Chat", icon: "glyph-message-square-text", cls: "text-where-c" },
  either: { code: "T/C", word: "Terminal or chat", icon: "glyph-arrow-left-right", cls: "text-where-tc" },
} as const;

/** Agent-lab "where" chip (DESIGN §2.2, §5.4): a 1px HUD chip with icon + [code] + word. */
export function LabTag({ where, agent, compact = false }: { where: LabMeta["where"]; agent?: LabMeta["agent"]; compact?: boolean }) {
  const { code, icon, cls } = TAGS[where];
  // Only `cli` labs are tied to a terminal. The rest can be done in an app too (lab-other-agent.tsx).
  const word = agent && agent !== "cli" && where !== "chat" ? (where === "either" ? "Terminal, app or chat" : "Terminal or app") : TAGS[where].word;
  return (
    <span className={`chip min-h-6 ${compact ? "px-1.5" : ""} ${cls}`}>
      <span aria-hidden className={`glyph size-3.5 ${icon}`} />
      <span>
        [{code}]{compact ? <span className="sr-only"> {word}</span> : ` ${word}`}
      </span>
    </span>
  );
}

/** Which agents a lab works in: any of them, or only Claude Code. */
export function AgentTag({ agent }: { agent: LabMeta["agent"] }) {
  return <span className="chip min-h-6">{agent === "any" ? "Any agent" : "Needs Claude Code"}</span>;
}
