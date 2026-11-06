import type { ReactNode } from "react";
import { Info, Lightbulb, TriangleExclamationPoint } from "lucide-react";
import "./blocks.css";

const KINDS = {
  note: { cls: "callout-note", Icon: Info, word: "Note" },
  warn: { cls: "callout-warn", Icon: TriangleExclamationPoint, word: "Watch for" },
  key: { cls: "callout-key", Icon: Lightbulb, word: "Key idea" },
};

/** A HUD panel aside in the lesson column: icon plus title in the kind's colour (DESIGN §5.6). */
export function Callout({
  title,
  kind = "note",
  children,
}: {
  title?: string;
  kind?: keyof typeof KINDS;
  children: ReactNode;
}) {
  const k = KINDS[kind];
  return (
    <aside className={`not-prose callout ${k.cls}`}>
      <p className="callout-h">
        <k.Icon aria-hidden /> {title ?? k.word}
      </p>
      <div className="text-body leading-relaxed text-ink [&_code]:bg-plate [&_code]:px-1 [&_code]:font-code [&_code]:text-[0.9em] [&_li]:ml-5 [&_li]:list-disc [&_li+li]:mt-1 [&>p+p]:mt-2">
        {children}
      </div>
    </aside>
  );
}
