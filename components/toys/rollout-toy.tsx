"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { act, blocked, did, later, moveOf, MOVES, over, PERIODS, real, SIZE, SLOTS, START, team, TEAMS, type Act, type MoveId, type State, type TeamId } from "./rollout-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./rollout.css";

const ICON: Record<MoveId, HoloIconName> = { sit: "people", show: "eye", managers: "person", time: "clock", no: "door", habit: "loop", training: "book", board: "chart", require: "lock" };
/** Where each team sits, in percent across and down the room. The lines join their middles. */
const AT: Record<TeamId, [number, number]> = { engineering: [25, 16], product: [75, 16], support: [50, 50], dispatch: [25, 84], finance: [75, 84] };
const LINKS = TEAMS.flatMap((t) => t.near.filter((n) => t.id < n).map((n) => [t.id, n] as const));
const weeks = (period: number) => `Weeks ${period * 2 - 1} and ${period * 2}`;

function Meter({ name, n, tone }: { name: string; n: number; tone: string }) {
  return (
    <div data-tone={tone}>
      <dt>{name}</dt>
      <dd><b>{n}</b> of 40<i aria-hidden="true"><i style={{ width: `${n * 2.5}%` }} /></i></dd>
    </div>
  );
}

export function RolloutToy() {
  const [s, setS] = useState<State>(START);
  const [at, setAt] = useState<TeamId>("engineering");
  const head = useRef<HTMLHeadingElement>(null);
  const said = useRef<HTMLDivElement>(null);
  const done = over(s);
  const end = done ? later(s) : null;
  const known = did(s, "no");

  function go(a: Act) {
    if (blocked(s, a)) return;
    const next = act(s, a);
    flushSync(() => setS(next));
    if (over(next)) {
      head.current?.focus({ preventScroll: true });
      head.current?.scrollIntoView({ block: "start" });
    } else said.current?.scrollIntoView({ block: "nearest" });
  }
  function again() {
    flushSync(() => {
      setS(START);
      setAt("engineering");
    });
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "start" });
  }

  const move = (id: MoveId) => {
    const m = moveOf(id);
    const a: Act = m.perTeam ? { move: id, team: at } : { move: id };
    const why = blocked(s, a);
    return (
      <li key={id}>
        {/* Not `disabled`, so the keyboard stays where it was after a move. */}
        <button type="button" aria-disabled={!!why} onClick={() => go(a)}>
          <HoloIcon name={ICON[id]} />
          <span><b>{m.name}</b><small>{why ?? m.about}</small></span>
        </button>
      </li>
    );
  };

  return (
    <Toy
      title="Eight weeks with 40 people"
      goal={
        <>
          You can spare two half-days every two weeks. The lines show which teams sit together and ask each other for help. Pick a team, then choose what to do with each half-day. <b>By the end, can you have people using AI for real work, and knowing when not to?</b>
        </>
      }
      note="Fernway, its people and all the numbers are invented. Real teams are harder to predict."
    >
      <div className="rollout">
        <div className="rollout-top">
          <h4 ref={head} tabIndex={-1}>{done ? "Three months later" : weeks(s.period)}</h4>
          {!done && <p><span aria-hidden="true">{Array.from({ length: SLOTS }, (_, i) => <i key={i} data-left={i < s.left || undefined} />)}</span>{s.left} {s.left === 1 ? "half-day" : "half-days"} left</p>}
        </div>

        <dl className="rollout-meters">
          <Meter name="Opened it this week, says the usage page" n={end ? end.opened : s.opened} tone="amber" />
          <Meter name="Use it for real work, from what you see" n={end ? end.real : real(s)} tone="teal" />
        </dl>

        {end && (
          <div role="status" className="rollout-end" data-tone={end.good ? "teal" : "amber"}>
            <p className="rollout-title"><HoloIcon name={end.good ? "check" : "warning"} /><b>{end.title}</b></p>
            <p>{end.text}</p>
            <p>{end.cost}</p>
          </div>
        )}
        {end && (
          <div className="rollout-log">
            <h5>What you did</h5>
            <ol>
              {Array.from({ length: PERIODS }, (_, p) => {
                let used = 0;
                const mine = s.done.filter((a) => {
                  const here = Math.floor(used / SLOTS) === p;
                  used += moveOf(a.move).slots;
                  return here;
                });
                return <li key={p}><b>{weeks(p + 1)}</b>{mine.map((a) => moveOf(a.move).name + (a.team ? ` (${team(a.team).name})` : "")).join(". ")}</li>;
              })}
            </ol>
          </div>
        )}

        <p className="rollout-cap">{end ? "The office at the end of week eight" : "The office"}</p>
        <div className="rollout-room">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {LINKS.map(([a, b]) => <line key={a + b} data-on={!done && (a === at || b === at) ? "" : undefined} x1={AT[a][0]} y1={AT[a][1]} x2={AT[b][0]} y2={AT[b][1]} />)}
          </svg>
          {TEAMS.map((t) => {
            const { real: r, tried, no } = s.teams[t.id];
            const rest = SIZE - r - tried - no;
            const dots = [...Array(r).fill("real"), ...Array(tried).fill("tried"), ...Array(rest).fill("none"), ...Array(no).fill(known ? "no" : "none")];
            const more = `. Sits near ${t.near.map((n) => team(n).name).join(" and ")}. ${r} use it for real work, ${tried} tried it once, ${known ? `${rest} haven't started, ${no} said no for a good reason` : `${rest + no} haven't started`}.`;
            const inside = (
              <>
                <b>{t.name}</b>
                <small>{t.job}</small>
                <span className="rollout-dots" aria-hidden="true">{dots.map((d, i) => <i key={i} data-d={d} />)}</span>
                <span className="sr-only">{more}</span>
              </>
            );
            const style = { left: `${AT[t.id][0]}%`, top: `${AT[t.id][1]}%` };
            return done
              ? <div key={t.id} className="rollout-team" style={style}>{inside}</div>
              : <button key={t.id} type="button" className="rollout-team" style={style} aria-pressed={at === t.id} onClick={() => setAt(t.id)}>{inside}</button>;
          })}
        </div>
        <ul className="rollout-key">
          <li><i data-d="real" />Uses it for real work</li>
          <li><i data-d="tried" />Tried it once</li>
          <li><i data-d="none" />Hasn&apos;t started</li>
          {known && <li><i data-d="no" />Said no, for a good reason</li>}
        </ul>

        {!done && (
          <>
            <div ref={said} role="status" className="rollout-said">
              <p>{s.said || "Six people use it every day, and three of those are in Engineering. Ten people tried it once. The other 24 haven't started."}</p>
              {s.left === SLOTS && s.done.length > 0 && <p><b>Two weeks pass.</b> {s.news.join(" ") || "Nothing slips."}</p>}
            </div>
            <div className="rollout-moves">
              <h5>With {team(at).name}</h5>
              <ul>{MOVES.filter((m) => m.perTeam).map((m) => move(m.id))}</ul>
              <h5>With all 40 people</h5>
              <ul>{MOVES.filter((m) => !m.perTeam).map((m) => move(m.id))}</ul>
            </div>
          </>
        )}
        {end && <div className="toy-row"><Button size="sm" variant={end.good ? "ghost" : "primary"} onClick={again}>Start the eight weeks again</Button></div>}
      </div>
    </Toy>
  );
}
