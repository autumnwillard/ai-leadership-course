import type { LabMeta } from "@/lib/content";

// CSS mask glyphs, not lucide-react: /map shows one per lab lesson (globals.css).
const TAGS = {
  terminal: { code: "T", word: "Terminal", icon: "glyph-square-terminal", cls: "border-where-t text-where-t" },
  chat: { code: "C", word: "Chat", icon: "glyph-message-square-text", cls: "border-where-c text-where-c" },
  either: { code: "T/C", word: "Terminal or chat", icon: "glyph-arrow-left-right", cls: "border-where-tc text-where-tc" },
} as const;

/** Agent-lab "where" chip (DESIGN §2.5): outlined, bracketed, icon + code + word. */
export function LabTag({ where, compact = false }: { where: LabMeta["where"]; compact?: boolean }) {
  const { code, word, icon, cls } = TAGS[where];
  return (
    <span className={`inline-flex min-h-6 items-center gap-1 rounded-sm border px-1.5 text-hud ${cls}`}>
      <span aria-hidden className={`glyph size-3.5 ${icon}`} />
      <span>
        [{code}]{compact ? <span className="sr-only"> {word}</span> : ` ${word}`}
      </span>
    </span>
  );
}
