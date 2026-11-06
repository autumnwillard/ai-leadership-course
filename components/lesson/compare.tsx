import { useId, type ReactNode } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import "./blocks.css";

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
        <figcaption id={id} className="not-prose cmp-cap">
          {title}
        </figcaption>
      )}
      <div className="grid gap-3 md:grid-cols-2">{children}</div>
    </figure>
  );
}

const TONES = {
  neutral: { cls: "", Icon: null, word: null },
  worse: { cls: "side-worse", Icon: CircleX, word: "Weaker" },
  better: { cls: "side-better", Icon: CircleCheck, word: "Stronger" },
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
      className={`side ${t.cls}`}
    >
      <h4 id={id} className="not-prose side-h">
        <span className="text-ui font-semibold text-fg">{label}</span>
        {t.Icon && (
          <span className="chip">
            <t.Icon aria-hidden /> {t.word}
          </span>
        )}
      </h4>
      <div className="text-ui leading-relaxed [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_pre]:text-[0.8125rem]">
        {children}
      </div>
    </section>
  );
}
