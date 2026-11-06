"use client";

import { useDeferredValue, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { ReactNode } from "react";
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
  intro,
}: GlossaryBrowserData & {
  categories: Record<GlossaryCategory, string>;
  /** Server-rendered lead paragraph for the header. */
  intro: ReactNode;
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
    <>
      <header className="cdx-head hud-ticks hud-grid">
        <span aria-hidden className="micro cdx-micro">
          REF / CDX · {String(entries.length).padStart(3, "0")}
        </span>
        <div className="cdx-id">
          <p className="cdx-kicker">Reference · Glossary</p>
          <h1 className="cdx-title">Codex</h1>
          <p className="cdx-intro">{intro}</p>
        </div>
        <p className="cdx-readout">
          <span className="num">{entries.length}</span> <span className="cdx-readout-unit">terms</span>
        </p>

        <div className="cdx-controls">
          <div className="cdx-field">
            <label htmlFor="glossary-search" className="cdx-label">
              Search terms
            </label>
            <div className="cdx-input-wrap">
              <Search aria-hidden className="cdx-input-icon" />
              <input
                id="glossary-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Term, alias or definition"
                autoComplete="off"
                aria-describedby="glossary-count"
                className="cdx-input"
              />
            </div>
          </div>
          <div role="group" aria-label="Group terms" className="cdx-seg">
            {(
              [
                ["az", "A–Z"],
                ["category", "By category"],
              ] as const
            ).map(([m, label]) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <p id="glossary-count" aria-live="polite" className="cdx-count">
        {q ? `${visible.length} of ${entries.length} terms match` : `${entries.length} terms`}
      </p>

      {groups.length > 1 && (
        <nav aria-label="Jump to group" className="cdx-jump">
          {groups.map((g) => (
            <a key={g.key} href={`#${g.key}`}>
              {g.label}
            </a>
          ))}
        </nav>
      )}

      {groups.length === 0 ? (
        <div className="hud-panel cdx-empty">
          <p className="text-body">No terms match “{query}”.</p>
          <button type="button" onClick={() => setQuery("")} className="btn btn-quiet btn-sm mt-3">
            <X aria-hidden /> Clear search
          </button>
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.key} aria-labelledby={g.key} className="cdx-group">
            <h2 id={g.key} className="cdx-group-h">
              <span>{g.label}</span>
              <span aria-hidden className="num cdx-group-n">
                {String(g.items.length).padStart(2, "0")}
              </span>
            </h2>
            <div className="cdx-list">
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
    </>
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
      className="cdx-entry"
    >
      <div className="cdx-entry-top">
        <h3 id={`${e.id}-term`} className="cdx-term">
          {e.term}
        </h3>
        <span className="chip cdx-cat">{categoryLabel}</span>
      </div>
      {active && (
        <p className="cdx-linked">
          <span aria-hidden>▸ </span>Linked term
        </p>
      )}
      {e.aliases.length > 0 && <p className="cdx-aliases">Also called: {e.aliases.join(", ")}</p>}
      <p className="cdx-short">{e.short}</p>
      <p className="cdx-long">{e.long}</p>
      {(relatedTerms.length > 0 || lessonLinks.length > 0) && (
        <dl className="cdx-meta">
          {relatedTerms.length > 0 && (
            <>
              <dt>Related</dt>
              <dd className="cdx-chips">
                {relatedTerms.map((r) => (
                  <a key={r.id} href={`#${r.id}`} className="chip chip-signal cdx-chip-link">
                    {r.term}
                  </a>
                ))}
              </dd>
            </>
          )}
          {lessonLinks.length > 0 && (
            <>
              <dt>Taught in</dt>
              <dd>
                {lessonLinks.map((l, i) => (
                  <span key={l.href}>
                    {i > 0 && " · "}
                    <Link href={l.href} className="cdx-link">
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
