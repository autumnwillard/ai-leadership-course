"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { finder, INTERVIEWS, problems, QUOTES, search, type Mark, type Marks } from "./quotes-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./quotes.css";

const MARKS: { id: Mark; name: string; sign: string; means: string }[] = [
  { id: "exact", name: "Word for word", sign: "✓", means: "They said exactly this." },
  { id: "changed", name: "Changed", sign: "≈", means: "They said something close to it." },
  { id: "missing", name: "Not there", sign: "✕", means: "Nobody said it." },
];

function Found({ text, re }: { text: string; re: RegExp }) {
  const [before, hit, ...after] = text.split(re);
  return hit === undefined ? text : <>{before}<mark>{hit}</mark>{after.join("")}</>;
}

export function QuotesToy() {
  const [at, setAt] = useState(0);
  const [marks, setMarks] = useState<Marks>({});
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [tried, setTried] = useState<string[]>([]);
  const [sent, setSent] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);

  const quote = QUOTES[at];
  const next = QUOTES.findIndex((_, i) => !marks[i]);
  const wrong = sent ? problems(marks, tried) : [];
  const bad = wrong[0];
  const re = finder(query);
  const { hits, tooMany } = search(query);

  function look(q: string) {
    setText(q);
    setQuery(q);
    if (finder(q)) setTried([...tried, q]);
  }
  function open(i: number) {
    setAt(i);
    setText("");
    setQuery("");
  }
  function go(change: () => void) {
    change();
    // The heading's words change with the screen, so it's the place to read on from.
    requestAnimationFrame(() => {
      head.current?.focus({ preventScroll: true });
      head.current?.scrollIntoView({ block: "nearest" });
    });
  }

  const places = [...new Set(hits.map((h) => `${INTERVIEWS[+h[0]].who}'s interview`))].join(" and ");
  const found = !query
    ? "Tap some words from the quote, or type your own."
    : !re
      ? "Type at least two letters."
      : tooMany
        ? `“${query}” is on ${hits.length} lines, which is too many to help. Try words that fewer lines would have.`
        : hits.length
          ? `“${query}” is in ${hits.length} ${hits.length === 1 ? "place" : "places"}: ${places}.`
          : `No match for “${query}”.${query.split(" ").length > 4 ? " The search needs every word to be the same, so one changed word is enough to hide a quote. Try two or three words from it." : ""}`;

  return (
    <Toy
      title="Check five quotes before Monday"
      goal={
        <>
          You work at a town library. The town council meets on Monday to decide if it will pay to open the library on Sundays. A colleague interviewed three visitors, and an agent summarized what they said. Ines, the library director, will read the summary&apos;s quotes out loud, with all three visitors in the room. <b>Search the interviews for each quote and mark what you find.</b>
        </>
      }
      note="The library, the people and the interviews are invented."
    >
      <div className="quotes-paper">
        <p className="quotes-claim">
          <small>{sent && !bad ? "The summary, after your changes" : "The agent's summary"}</small>
          {sent && !bad ? "None of the three visitors asked for Sunday opening. One wants the library to close later." : "Visitors want the library to open on Sundays."}
        </p>
        {!sent && (
          <ol className="quotes-tabs" aria-label="Quotes in the summary">
            {QUOTES.map((q, i) => {
              const m = MARKS.find((x) => x.id === marks[i]);
              return (
                <li key={i}>
                  <button type="button" data-mark={m?.id} aria-current={i === at ? "step" : undefined} onClick={() => open(i)}>
                    <span><span className="sr-only">Quote </span>{i + 1}</span>
                    <b aria-hidden>{m?.sign ?? "?"}</b>
                    <span className="sr-only">{m ? `, ${m.name}` : ", not marked"}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
        <h4 ref={head} tabIndex={-1} className="quotes-h">
          {!sent ? `Quote ${at + 1} of ${QUOTES.length}` : bad ? "At Monday's meeting" : "What Ines reads out on Monday"}
        </h4>
        {!sent ? (
          <>
            <blockquote>
              “{quote.text}” <cite>{quote.who}</cite>
            </blockquote>
            <div className="quotes-chips" role="group" aria-label="Search for words from this quote">
              {quote.chips.map((c) => (
                <button key={c} type="button" aria-pressed={query === c} onClick={() => look(c)}>{c}</button>
              ))}
              <button type="button" aria-pressed={query === quote.text} onClick={() => look(quote.text)}>The whole quote</button>
            </div>
          </>
        ) : bad ? (
          <blockquote className="is-bad">
            “{QUOTES[bad.i].text}” <cite>{QUOTES[bad.i].who}</cite>
          </blockquote>
        ) : (
          <ul className="quotes-final">
            {QUOTES.map((q, i) => (
              <li key={i} data-mark={q.truth}>
                <p>{q.after.text ? <>“{q.after.text}” <cite>{q.who}</cite></> : <s>“{q.text}”</s>}</p>
                <small><span aria-hidden>{MARKS.find((m) => m.id === q.truth)!.sign}</span> {q.after.note}</small>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!sent && (
        <form
          className="quotes-search"
          onSubmit={(e) => {
            e.preventDefault();
            look(text.trim());
          }}
        >
          <label htmlFor="quotes-q">Search the three interviews</label>
          <input id="quotes-q" type="search" enterKeyHint="search" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} />
          <Button type="submit" size="sm" variant="secondary">Search</Button>
        </form>
      )}

      <div role="status" className={sent ? `quotes-end${bad ? " is-bad" : ""}` : "quotes-say"}>
        {!sent ? (
          found
        ) : bad ? (
          <>
            <p>{bad.why}</p>
            {wrong.length > 1 && <p>{wrong.length === 2 ? "One other quote" : `${wrong.length - 1} other quotes`} went wrong too.</p>}
          </>
        ) : (
          <p>
            <b>Every quote is safe to read out.</b> With the real words back in, the summary says something different, and the council won&apos;t pay for Sundays because of things nobody said.
          </p>
        )}
      </div>

      {!sent ? (
        <>
          <ul className="quotes-files" aria-label="Interviews">
            {INTERVIEWS.map((f, i) => {
              const n = hits.filter((h) => +h[0] === i).length;
              return (
                <li key={f.who} className={n && !tooMany ? "is-hit" : ""}>
                  <h5>
                    <HoloIcon name="note" /> {f.who} {query && re && <small>{n} {n === 1 ? "match" : "matches"}</small>}
                  </h5>
                  {f.pairs.map((p, j) => {
                    const hit = hits.includes(`${i}.${j}`);
                    return hit && !tooMany && re ? (
                      <div key={j} className="quotes-pair">
                        <p className="is-q"><Found text={p.q} re={re} /></p>
                        <p><b>{f.who}:</b> <Found text={p.a} re={re} /></p>
                      </div>
                    ) : (
                      <div key={j} className={`quotes-bars${hit ? " is-lit" : ""}`} aria-hidden>
                        <i style={{ width: `${Math.min(70, p.q.length * 1.3)}%` }} />
                        <i style={{ width: `${Math.min(100, p.a.length * 1.4)}%` }} />
                      </div>
                    );
                  })}
                </li>
              );
            })}
          </ul>
          <div className="quotes-marks" role="group" aria-label={`What you found out about quote ${at + 1}`}>
            {MARKS.map((m) => (
              <button key={m.id} type="button" data-mark={m.id} aria-pressed={marks[at] === m.id} onClick={() => setMarks({ ...marks, [at]: m.id })}>
                <b><span aria-hidden>{m.sign}</span> {m.name}</b>
                <small>{m.means}</small>
              </button>
            ))}
          </div>
          <div className="toy-row">
            {next < 0 ? (
              <Button size="sm" onClick={() => go(() => setSent(true))}>Give the summary to Ines</Button>
            ) : (
              marks[at] && <Button size="sm" onClick={() => go(() => open(next))}>Next quote</Button>
            )}
          </div>
        </>
      ) : (
        <div className="toy-row">
          {bad ? (
            <Button size="sm" onClick={() => go(() => { setSent(false); open(bad.i); setMarks({ ...marks, [bad.i]: undefined }); })}>Check quote {bad.i + 1} again</Button>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => go(() => { setSent(false); open(0); setMarks({}); setTried([]); })}>Start over</Button>
          )}
        </div>
      )}
    </Toy>
  );
}
