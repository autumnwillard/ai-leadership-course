import { ArrowLeftRight, MessageSquareText, SquareTerminal } from "lucide-react";
import type { LabMeta } from "@/lib/content";

const TAGS = {
  terminal: { code: "T", word: "Terminal", Icon: SquareTerminal, cls: "border-where-t text-where-t" },
  chat: { code: "C", word: "Chat", Icon: MessageSquareText, cls: "border-where-c text-where-c" },
  either: { code: "T/C", word: "Either", Icon: ArrowLeftRight, cls: "border-where-tc text-where-tc" },
} as const;

/** Agent-lab "where" chip (DESIGN §2.5): outlined, bracketed, icon + code + word. */
export function LabTag({ where, compact = false }: { where: LabMeta["where"]; compact?: boolean }) {
  const { code, word, Icon, cls } = TAGS[where];
  return (
    <span className={`inline-flex min-h-6 items-center gap-1 rounded-sm border px-1.5 text-hud ${cls}`}>
      <Icon aria-hidden className="size-3.5" />
      <span>
        [{code}]{compact ? <span className="sr-only"> {word}</span> : ` ${word}`}
      </span>
    </span>
  );
}
