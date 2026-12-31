"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { deals, end, knows, moves, PEOPLE, person, say, TALK_TURNS, trust, TRUST_MAX, TRUST_WORDS, type PersonId, type Said } from "./talk-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./talk.css";

const HAIR: Record<PersonId, string> = {
  lena: "M38 74c-6-54 70-54 64 0M44 50c14 4 34 0 46-12",
  mina: "M40 58c-4-44 64-44 60 0M40 58c-8 12-8 26-4 36M100 58c8 12 8 26 4 36M44 52c18-2 30-8 36-18",
  raj: "M42 54c-2-10 2-16 8-18 2-8 12-10 18-7 6-6 18-4 21 4 8 2 11 12 9 21M42 54c10-6 46-6 56 0",
};

/** Who you're talking to. They lean away with their arms folded, or toward you, as trust changes. */
function Face({ id, level, serious }: { id: PersonId; level: number; /** They're telling you something that's hard to say. */ serious: boolean }) {
  const mood = level <= 1 ? "shut" : level <= 2 || serious ? "careful" : "open";
  return (
    <svg viewBox="0 0 140 160" className="talk-face" data-mood={mood} aria-hidden="true">
      <g>
        <path d="M18 158c2-32 22-44 52-44s50 12 52 44" />
        <path d="M60 102v12c3 7 17 7 20 0v-12" />
        <path d="M42 62c0-36 56-36 56 0v12c0 40-56 40-56 0z" />
        <path className="n" d={HAIR[id]} />
        {id === "lena" && <path className="n" d="M48 70h17v11H48zM75 70h17v11H75zM65 74h10" />}
        <path className="n" d={mood === "shut" ? (id === "lena" ? "M50 63l14 4M90 63l-14 4" : "M50 66l13-5M90 66l-13-5") : mood === "careful" ? "M51 64h12M77 64h12" : "M50 63q7-5 13 0M77 63q7-5 13 0"} />
        <circle className="f" cx="57" cy="75" r="2.6" />
        <circle className="f" cx="83" cy="75" r="2.6" />
        <path className="n" d={mood === "shut" ? "M61 95q9-5 18 0" : mood === "careful" ? "M61 93h18" : "M59 90q11 9 22 0"} />
        {mood === "shut" && <path className="n" d="M34 146c20-10 40-8 64 4M106 140c-18-2-44 6-62 16" />}
      </g>
    </svg>
  );
}

function Trust({ level }: { level: number }) {
  return (
    <div className="talk-trust">
      <p>Trust: <b>{TRUST_WORDS[level]}</b></p>
      <span aria-hidden>{Array.from({ length: TRUST_MAX }, (_, i) => <i key={i} className={i < level ? "is-on" : ""} />)}</span>
    </div>
  );
}
const change = (n: number) => (n > 0 ? { sign: "▲", text: "Trust went up", tone: "teal" } : n < 0 ? { sign: "▼", text: "Trust went down", tone: "amber" } : { sign: "–", text: "No change", tone: "dim" });

export function TalkToy() {
  const [id, setId] = useState<PersonId>("lena");
  const [log, setLog] = useState<Said[]>([]);
  const [deal, setDeal] = useState<string | null>(null);
  const [ended, setEnded] = useState<Partial<Record<PersonId, boolean>>>({});
  const head = useRef<HTMLHeadingElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const move = useRef(false);

  // The buttons change after each choice, so focus goes to the heading above the new ones.
  useEffect(() => {
    if (!move.current) return;
    move.current = false;
    head.current?.focus({ preventScroll: true });
    stage.current?.scrollIntoView({ block: "nearest" });
  }, [log, deal]);

  const p = person(id);
  const told = knows(log);
  const left = TALK_TURNS - log.length;
  const last = log.at(-1);
  const result = deal ? end(p, log, deal) : null;
  const level = result?.trust ?? trust(log);

  function start(who: PersonId) {
    setId(who);
    setLog([]);
    setDeal(null);
  }
  function agree(d: string) {
    move.current = true;
    setDeal(d);
    setEnded({ ...ended, [id]: ended[id] || end(p, log, d).won });
  }

  return (
    <Toy
      title="Three conversations"
      goal={
        <>
          Choose who to talk to. You can say three things, and then you agree on what happens next. <b>Find out what they&apos;re slow to tell you, and use it.</b> What they tell you depends on how much they trust you.
        </>
      }
      note="Larkspur and the people are made up. Real people are harder to predict."
    >
      <div role="group" aria-label="Who to talk to" className="talk-who">
        {PEOPLE.map((x) => (
          <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => start(x.id)}>
            <b>{x.name}</b>
            <small>{x.job}</small>
            {ended[x.id] !== undefined && <small className={ended[x.id] ? "is-won" : ""}>{ended[x.id] ? "✓ It went well" : "Not yet"}</small>}
          </button>
        ))}
      </div>

      <div ref={stage} className="talk-stage" data-tone={result ? (result.won ? "teal" : "amber") : undefined}>
        <div className="talk-them">
          <Face id={id} level={level} serious={!result && !!last?.told} />
          <Trust level={level} />
        </div>
        <div role="status" className="talk-now">
          <div key={`${id}${log.length}${deal}`}>
            {result ? (
              <>
                <p className="talk-dim">Two months later</p>
                <h4 className="talk-title">{result.title}</h4>
                <p>{result.later}</p>
              </>
            ) : (
              <>
                {last ? <p className="talk-dim"><b>You:</b> {last.you}</p> : <p className="talk-dim">{p.why}</p>}
                <p className="talk-bubble">{last?.says ?? p.opens}</p>
                {last && <p className="talk-does">{last.does} <span data-tone={change(last.change).tone}>{change(last.change).sign} {change(last.change).text}</span></p>}
              </>
            )}
          </div>
        </div>
        <div className={`talk-fact${told ? " is-told" : ""}`}>
          <HoloIcon name={told ? "eye" : "lock"} />
          <p>{told ? <><b>What you found out:</b> {p.fact}</> : result ? `${p.name} never told you what was behind this.` : `There's something ${p.name} hasn't told you.`}</p>
        </div>
      </div>

      {result && (
        <div className="talk-after">
          <p><b>{result.won ? "What it cost:" : "Why it went that way:"}</b> {result.cost}</p>
          {result.hint && <p>{result.hint}</p>}
        </div>
      )}
      <h4 ref={head} tabIndex={-1} className="talk-h">
        {result ? "What you said" : left ? "What do you say?" : "What do you agree on?"}
        {!result && <span>{left ? `${left} ${left === 1 ? "thing" : "things"} left to say` : "Last step"}</span>}
      </h4>

      {!result && (
        <ul className="talk-picks">
          {(left ? moves(p, log).map((m) => ({ id: m.id, text: m.you })) : deals(p, log)).map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => {
                  if (!left) return agree(c.id);
                  move.current = true;
                  setLog(say(p, log, c.id));
                }}
              >
                “{c.text}”
              </button>
            </li>
          ))}
        </ul>
      )}

      {result && (
        <>
          <ol className="talk-log">
            {log.map((s) => {
              const c = change(s.change);
              return (
                <li key={s.move} data-tone={c.tone}>
                  <p>“{s.you}”</p>
                  <b>{c.sign} {c.text}{s.told && `, and ${p.name} told you`}</b>
                </li>
              );
            })}
            <li data-tone={result.won ? "teal" : "amber"}><p>“{p.deals.find((d) => d.id === deal)!.text}”</p><b>What you agreed</b></li>
          </ol>
          <div className="toy-row">
            <Button size="sm" variant={result.won ? "ghost" : "primary"} onClick={() => { move.current = true; start(id); }}>Talk to {p.name} again</Button>
          </div>
        </>
      )}
    </Toy>
  );
}
