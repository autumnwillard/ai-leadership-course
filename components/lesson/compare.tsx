import { useId, type ReactNode } from "react";
import { CircleCheck, CircleX } from "lucide-react";

/**
 * Side-by-side comparison of two outputs (before/after, with/without). Two columns from
 * md up, stacked below. Each side is a labelled region; the whole block is a labelled group.
 *
 * ```mdx
 * <Compare title="Same ask, with and without a brief">
 * <Side label="One-line ask" tone="worse">…markdown…</Side>
 * <Side label="With a brief" tone="better">…markdown…</Side>
 * </Compare>
 * ```
 */
export function Compare({ title, children }: { title?: string; children: ReactNode }) {
  const id = useId();
  return (
    <figure
      role="group"
      aria-labelledby={title ? id : undefined}
      aria-label={title ? undefined : "Comparison"}
      className="my-8"
    >
      {title && (
        <figcaption id={id} className="not-prose mb-3 text-hud text-fg-secondary">
          {title}
        </figcaption>
      )}
      <div className="grid gap-3 md:grid-cols-2">{children}</div>
    </figure>
  );
}

const TONES = {
  neutral: { edge: "border-t-border-strong", Icon: null, word: null, text: "" },
  worse: { edge: "border-t-danger", Icon: CircleX, word: "Weaker", text: "text-danger" },
  better: { edge: "border-t-success", Icon: CircleCheck, word: "Stronger", text: "text-success" },
} as const;

/** One side of a <Compare>. `tone` adds an icon and a word, never color alone. */
export function Side({
  label,
  tone = "neutral",
  children,
}: {
  label: string;
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  const id = useId();
  const t = TONES[tone];
  return (
    <section
      aria-labelledby={id}
      className={`min-w-0 rounded-md border border-border border-t-[3px] bg-surface-1 px-4 pb-4 pt-3 ${t.edge}`}
    >
      <h4 id={id} className="not-prose mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-ui font-semibold">{label}</span>
        {t.Icon && (
          <span className={`flex items-center gap-1 text-hud ${t.text}`}>
            <t.Icon aria-hidden className="size-3.5" /> {t.word}
          </span>
        )}
      </h4>
      <div className="text-ui leading-relaxed [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_pre]:text-[0.8125rem]">
        {children}
      </div>
    </section>
  );
}
