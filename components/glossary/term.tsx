import type { ReactNode } from "react";
import { getTerm } from "@/lib/glossary";
import { TermPopover } from "@/components/glossary/term-popover";

/**
 * `<Term id="context-window">context window</Term>` in MDX: an inline glossary
 * trigger with a popover (DESIGN §5.8). An unknown id throws, failing the page
 * in dev and the build.
 */
export async function Term({ id, children }: { id: string; children?: ReactNode }) {
  const t = await getTerm(id);
  return (
    <TermPopover id={t.id} term={t.term} short={t.short} related={t.relatedTerms.slice(0, 3)}>
      {children ?? t.term}
    </TermPopover>
  );
}
