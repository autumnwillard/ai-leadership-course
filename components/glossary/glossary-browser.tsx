"use client";

import { useDeferredValue, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import type { GlossaryBrowserData, GlossaryBrowserEntry as GlossaryEntry, GlossaryCategory, ResolvedLesson } from "@/lib/glossary";

type Mode = "az" | "category";

function subscribeHash(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}
const readHash = () => decodeURIComponent(window.location.hash.slice(1));

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

/** Searchable glossary (DESIGN §5.8): A–Z or by category, deep links via #id. */
export function GlossaryBrowser({
  entries,
  lessons,
  categories,
}: GlossaryBrowserData & {
  categories: Record<GlossaryCategory, string>;
}) {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<Mode>("az");
  const deferred = useDeferredValue(query);
  const target = useSyncExternalStore(subscribeHash, readHash, () => "");

  const terms = useMemo(() => new Map(entries.map((e) => [e.id, e.term])), [entries]);
  const haystacks = useMemo(
    () => new Map(entries.map((e) => [e.id, norm([e.term, ...e.aliases, e.short].join(" \u0000 "))])),
    [entries],
  );

  const q = norm(deferred.trim());
  // The deep-linked term always stays visible, even when a search would hide it.
  const visible = entries.filter((e) => !q || e.id === target || haystacks.get(e.id)!.includes(q));

  const groups = useMemo(() => {
    if (mode === "category") {
      return (Object.keys(categories) as GlossaryCategory[])
        .map((c) => ({ key: `cat-${c}`, label: categories[c], items: visible.filter((e) => e.category === c) }))
        .filter((g) => g.items.length);
    }
    const byLetter = new Map<string, GlossaryEntry[]>();
    for (const e of visible) {
      const ch = e.term[0].toUpperCase();
      const letter = /[A-Z]/.test(ch) ? ch : "#";
      byLetter.set(letter, [...(byLetter.get(letter) ?? []), e]);
    }
    return [...byLetter].map(([letter, items]) => ({ key: `letter-${letter === "#" ? "other" : letter.toLowerCase()}`, label: letter, items }));
  }, [mode, visible, categories]);

  // Bring a deep-linked term into view and move focus to it.
  useEffect(() => {
    if (!target) return;
    const el = document.getElementById(target);
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    el.focus({ preventScroll: true });
  }, [target]);

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-0 flex-1 basis-64">
          <label htmlFor="glossary-search" className="text-ui font-semibold">
            Search terms
          </label>
          <div className="relative mt-1">
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
            <input
              id="glossary-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Term, alias or definition"
              autoComplete="off"
              aria-describedby="glossary-count"
              className="h-10 w-full rounded-md border border-input bg-surface-1 pl-9 pr-3 text-body placeholder:text-fg-muted focus:border-signal [&::-webkit-search-cancel-button]:hidden"
            />
          </div>
        </div>
        <div role="group" aria-label="Group terms" className="flex rounded-md border border-input p-0.5">
          {(
            [
              ["az", "A–Z"],
              ["category", "By category"],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={`min-h-9 rounded-[3px] px-3 text-ui ${
                mode === m ? "bg-primary font-semibold text-primary-foreground" : "text-fg-secondary hover:bg-surface-3 hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <p id="glossary-count" aria-live="polite" className="mt-3 text-hud text-fg-secondary">
        {q ? `${visible.length} of ${entries.length} terms match` : `${entries.length} terms`}
      </p>

      {groups.length > 1 && (
        <nav aria-label="Jump to group" className="mt-4 flex flex-wrap gap-1">
          {groups.map((g) => (
            <a
              key={g.key}
              href={`#${g.key}`}
              className="flex min-h-8 min-w-8 items-center justify-center rounded-sm bg-surface-2 px-2 text-hud text-fg-secondary hover:bg-surface-3 hover:text-foreground"
            >
              {g.label}
            </a>
          ))}
        </nav>
      )}

      {groups.length === 0 ? (
        <div className="mt-8 rounded-md border border-dashed border-border-strong p-6">
          <p className="text-body">No terms match “{query}”.</p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="mt-3 inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-ui text-signal hover:bg-surface-3"
          >
            <X aria-hidden className="size-4" /> Clear search
          </button>
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.key} aria-labelledby={g.key} className="mt-8">
            <h2
              id={g.key}
              className="sticky top-(--header-h) z-10 -mx-2 border-b border-border bg-background px-2 py-2 font-mono text-hud text-fg-secondary"
            >
              {g.label}
            </h2>
            <div className="mt-2 divide-y divide-border">
              {g.items.map((e) => (
                <GlossaryItem
                  key={e.id}
                  entry={e}
                  active={e.id === target}
                  categoryLabel={categories[e.category]}
                  terms={terms}
                  lessons={lessons}
                />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

function GlossaryItem({
  entry: e,
  active,
  categoryLabel,
  terms,
  lessons,
}: {
  entry: GlossaryEntry;
  active: boolean;
  categoryLabel: string;
  terms: Map<string, string>;
  lessons: ResolvedLesson[];
}) {
  const relatedTerms = e.related.map((id) => ({ id, term: terms.get(id) ?? id }));
  const lessonLinks = e.lessons.map((i) => lessons[i]);
  return (
    <article
      id={e.id}
      tabIndex={-1}
      aria-labelledby={`${e.id}-term`}
      data-target={active || undefined}
      className="scroll-mt-[calc(var(--header-h)+3.5rem)] border-l-[3px] border-l-transparent py-5 pl-4 pr-2 outline-none data-target:border-l-signal data-target:bg-surface-1"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id={`${e.id}-term`} className="text-h3">
          {e.term}
        </h3>
        <span className="rounded-sm bg-surface-2 px-1.5 py-0.5 text-hud text-fg-secondary">{categoryLabel}</span>
      </div>
      {active && (
        <p className="mt-1 text-hud text-signal">
          <span aria-hidden>▸ </span>Linked term
        </p>
      )}
      {e.aliases.length > 0 && (
        <p className="mt-1 text-ui text-fg-secondary">
          Also called: {e.aliases.join(", ")}
        </p>
      )}
      <p className="mt-3 max-w-reading text-body font-semibold">{e.short}</p>
      <p className="mt-2 max-w-reading text-body text-fg-secondary">{e.long}</p>
      {(relatedTerms.length > 0 || lessonLinks.length > 0) && (
        <dl className="mt-3 grid gap-x-3 gap-y-1 text-ui sm:grid-cols-[auto_1fr]">
          {relatedTerms.length > 0 && (
            <>
              <dt className="text-fg-secondary">Related</dt>
              <dd>
                {relatedTerms.map((r, i) => (
                  <span key={r.id}>
                    {i > 0 && ", "}
                    <a href={`#${r.id}`} className="text-signal underline underline-offset-2 hover:decoration-2">
                      {r.term}
                    </a>
                  </span>
                ))}
              </dd>
            </>
          )}
          {lessonLinks.length > 0 && (
            <>
              <dt className="text-fg-secondary">Taught in</dt>
              <dd>
                {lessonLinks.map((l, i) => (
                  <span key={l.href}>
                    {i > 0 && " · "}
                    <Link href={l.href} className="text-signal underline underline-offset-2 hover:decoration-2">
                      {l.label}
                    </Link>
                  </span>
                ))}
              </dd>
            </>
          )}
        </dl>
      )}
    </article>
  );
}
