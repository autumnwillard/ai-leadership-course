import type { ReactNode } from "react";
import { splitInlineCode } from "@/lib/inline";

/** Inline code chip in prose (DESIGN §5.13): not a console island. */
export const INLINE_CODE = "rounded-sm bg-surface-2 px-1 font-mono text-[0.9em]";

/** Renders a string with `backtick` spans as <code>. Non-string content passes through. */
export function InlineText({ children }: { children: ReactNode }) {
  if (typeof children !== "string") return <>{children}</>;
  return (
    <>
      {splitInlineCode(children).map((p, i) =>
        p.code ? (
          <code key={i} className={INLINE_CODE}>
            {p.text}
          </code>
        ) : (
          p.text
        ),
      )}
    </>
  );
}
