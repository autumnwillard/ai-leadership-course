"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { agreed, compare, nextOpen, pieces, QUESTIONS, SOURCES, VERDICTS, type Answer, type Answers, type Mark, type QuestionId, type SourceId } from "./sources-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./sources.css";

const ICON: Record<QuestionId, HoloIconName> = { done: "tools", check: "search", sell: "money", age: "clock", wrong: "warning" };
const SHORT: Record<SourceId, string> = { torres: "Torres", husain: "Husain and Shankar", cagan: "Cagan", anthropic: "Anthropic" };
const MARK: Record<Mark, { sign: string; word: string }> = {
  helps: { sign: "+", word: "Helps" },
  careful: { sign: "!", word: "Be careful" },
  unsaid: { sign: "?", word: "Not in lesson" },
};

function Marked({ mark }: { mark: Mark }) {
  return (
    <span className="toy-sources-mark" data-mark={mark}>
      <i aria-hidden="true">{MARK[mark].sign}</i> {MARK[mark].word}
    </span>
  );
}

export function SourcesToy() {
  const [at, setAt] = useState(0);
  const [draft, setDraft] = useState<Partial<Record<SourceId, Partial<Answer>>>>({});
  const [answers, setAnswers] = useState<Answers>({});
  const head = useRef<HTMLHeadingElement>(null);
  const result = useRef<HTMLHeadingElement>(null);
  const uid = useId();

  const s = SOURCES[at];
  const mine = draft[s.id] ?? {};
  const done = answers[s.id];
  const said = done && compare(s, done);
  const next = nextOpen(at, answers);
  const count = Object.keys(answers).length;

  const pick = (a: Partial<Answer>) => setDraft({ ...draft, [s.id]: { ...mine, ...a } });
  const focus = (r: typeof head) => requestAnimationFrame(() => r.current?.focus());
  function show() {
    const { verdict, by } = mine;
    if (!verdict || !by) return;
    setAnswers({ ...answers, [s.id]: { verdict, by } });
    focus(result);
  }
  function go(i: number) {
    setAt(i);
    focus(head);
  }
  function reset() {
    setDraft({});
    setAnswers({});
    go(0);
  }

  return (
    <Toy
      title="What would you do with each source?"
      goal={
        <>
          Read the five answers for each source. <b>Mark the answer that made up your mind, and choose what the team should do.</b> Then compare with what this lesson would do.
        </>
      }
    >
      <div className="toy-sources-tabs" role="group" aria-label="Sources">
        {SOURCES.map((x, i) => (
          <button key={x.id} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
            <b>{SHORT[x.id]}</b>
            <small>{answers[x.id] ? "✓ Decided" : "To decide"}</small>
          </button>
        ))}
      </div>

      <div className="toy-sources-file" data-done={done ? "" : undefined}>
        <h4 ref={head} tabIndex={-1}>
          {s.name}
        </h4>
        <p>{s.who}</p>
        <ul role="radiogroup" aria-label={`Which answer made up your mind about ${s.name}?`}>
          {QUESTIONS.map((q) => {
            const fact = s.facts[q.id];
            return (
              <li key={q.id} role="presentation" data-mark={done ? fact.mark : undefined} data-mine={mine.by === q.id || undefined}>
                <HoloIcon name={ICON[q.id]} />
                <div>
                  <label>
                    <input type="radio" name={`${uid}-by-${s.id}`} checked={mine.by === q.id} disabled={!!done} onChange={() => pick({ by: q.id })} aria-describedby={`${uid}-${q.id}`} />
                    <span>{q.ask}</span>
                  </label>
                  <p id={`${uid}-${q.id}`}>
                    {pieces(fact.text).map((p, i) => ("href" in p ? <a key={i} href={p.href}>{p.text}</a> : p.text))}
                  </p>
                  {done && (
                    <p className="toy-sources-tags">
                      <Marked mark={fact.mark} />
                      {done.by === q.id && <span>Decided it for you</span>}
                      {s.by === q.id && <span className="is-ours">Decided it for this lesson</span>}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        {!done && (
          <>
            <fieldset className="toy-sources-pick">
              <legend>What should the team do?</legend>
              {VERDICTS.map((v) => (
                <label key={v.id}>
                  <input type="radio" name={`${uid}-verdict-${s.id}`} checked={mine.verdict === v.id} onChange={() => pick({ verdict: v.id })} aria-describedby={`${uid}-${v.id}`} />
                  <span>
                    <b>{v.name}</b>
                    <small id={`${uid}-${v.id}`}>{v.means}</small>
                  </span>
                </label>
              ))}
            </fieldset>
            <div className="toy-row">
              <Button onClick={show} disabled={!mine.by || !mine.verdict}>
                Compare with this lesson
              </Button>
              {(!mine.by || !mine.verdict) && <span className="toy-hint">{!mine.by ? "First mark the answer that made up your mind." : "Now choose what the team should do."}</span>}
            </div>
          </>
        )}

        {said && (
          <div className="toy-sources-end" data-same={said.same || undefined}>
            <h4 ref={result} tabIndex={-1}>
              {said.head}
            </h4>
            <p>{said.text}</p>
            {next !== null && (
              <div className="toy-row">
                <Button onClick={() => go(next)}>Next: {SHORT[SOURCES[next].id]}</Button>
              </div>
            )}
          </div>
        )}
      </div>

      {next === null && (
        <div className="toy-sources-all">
          <h4>All four sell something, so that can&apos;t decide it</h4>
          <p>Look at the same two questions for all four sources:</p>
          <dl>
            {(["sell", "check"] as const).map((q) => (
              <div key={q}>
                <dt>{QUESTIONS.find((x) => x.id === q)!.ask}</dt>
                <dd>
                  <ul>
                    {SOURCES.map((x) => (
                      <li key={x.id}>
                        <b>{SHORT[x.id]}</b>
                        <Marked mark={x.facts[q].mark} />
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
          <p>The two that this lesson would follow are the two whose advice you can check for yourself.</p>
        </div>
      )}
      <div className="toy-row toy-sources-foot">
        <p role="status">
          {next !== null ? `${count} of ${SOURCES.length} decided` : `You chose the same as this lesson for ${agreed(answers)} of ${SOURCES.length}. A different answer can be a good one if you can explain it.`}
        </p>
        {count > 0 && (
          <Button variant="ghost" size="sm" onClick={reset}>
            Start over
          </Button>
        )}
      </div>
    </Toy>
  );
}
