"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { motionOK } from "@/lib/prefs";
import { DISAGREE, explain, LOOKS, ORDERS, passes, PILES, sort, wins, WORST, type Mark, type Pile, type Rules, type Week } from "./rules-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./rules.css";

const NONE: Rules = { look: null, order: null };
const ICON: Record<Pile, HoloIconName> = { today: "eye", reply: "send", none: "folder" };
const MARK: Record<Mark, string> = { caught: "✓ Reached you", missed: "✕ Should be in Read today", extra: "△ Didn't need you", later: "Wrong pile, but it can wait" };
const name = (p: Pile) => PILES.find((x) => x.id === p)!.name;

function Choose<T extends string>({ legend, options, value, onChange }: { legend: ReactNode; options: { id: T; text: string }[]; value: T | null; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      {options.map((o) => (
        <label key={o.id}>
          <input type="radio" name={`rules-${options[0].id}`} checked={value === o.id} onChange={() => onChange(o.id)} />
          <span>{o.text}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function RulesToy() {
  const [pick, setPick] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [rules, setRules] = useState<Rules>(NONE);
  const [week, setWeek] = useState<Week>(1);
  const [ran, setRan] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const before = useRef(new Map<string, DOMRect>());

  const cards = sort(week, ran ? rules : NONE);
  const win = ran && week === 2 && wins(rules);
  const gone = cards.filter((m) => !m.pile);

  // Cards slide from the pile they were in to the pile they're in now.
  useLayoutEffect(() => {
    const from = before.current;
    before.current = new Map();
    if (!from.size || !motionOK()) return;
    board.current?.querySelectorAll<HTMLElement>("[data-m]").forEach((el) => {
      const a = from.get(el.dataset.m!);
      const b = el.getBoundingClientRect();
      if (a && (a.x !== b.x || a.y !== b.y)) el.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px)` }, { transform: "none" }], { duration: 600, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
    });
  }, [ran, week, rules]);

  function show(w: Week, r: boolean) {
    if (w === week) board.current?.querySelectorAll<HTMLElement>("[data-m]").forEach((el) => before.current.set(el.dataset.m!, el.getBoundingClientRect()));
    setWeek(w);
    setRan(r);
  }
  function set(r: Partial<Rules>) {
    setRules({ ...rules, ...r });
    show(1, false);
  }
  function choose(id: string) {
    setPick(id);
    if (id !== WORST) return;
    setWriting(true);
    head.current?.focus();
  }
  function restart() {
    setPick(null); setWriting(false); setRules(NONE); setWeek(1); setRan(false);
    head.current?.focus();
  }

  return (
    <Toy
      title="Write a rule for next week"
      goal={
        <>
          You look after customers at a small company that delivers groceries. When something is out of stock, the packers swap it for something similar. You&apos;re trying out an agent that sorts customers&apos; messages into three piles. <b>Can you write two rules that work this week and next week?</b>
        </>
      }
      note="The company and its messages are invented."
    >
      <h4 ref={head} tabIndex={-1} className="toy-rules-head">
        {writing ? "Write the rules" : "You'd have moved four messages. Which one matters most?"}
      </h4>
      {!writing ? (
        <>
          <dl className="toy-rules-piles">
            {PILES.map((p) => (
              <div key={p.id} data-pile={p.id}>
                <dt><HoloIcon name={ICON[p.id]} />{p.name}</dt>
                <dd>{p.what}</dd>
              </div>
            ))}
          </dl>
          <ul className="toy-rules-pick">
            {DISAGREE.map((m) => (
              <li key={m.id}>
                <button type="button" aria-pressed={pick === m.id} onClick={() => choose(m.id)}>
                  <span>{m.text}</span>
                  <small>Agent: <b data-pile={m.agent}>{name(m.agent)}</b></small>
                  <small>You: <b data-pile={m.you}>{name(m.you)}</b></small>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <p className="toy-rules-why">The almond message matters most. It starts with a thank-you, so the agent put it where nobody looks. But your company sent nuts to a child with a nut allergy, and it could happen again.</p>
          <div className="toy-rules-form">
            <Choose legend={<><b>Rule 1.</b> Put a message in Read today if…</>} options={LOOKS} value={rules.look} onChange={(look) => set({ look })} />
            <Choose legend={<><b>Rule 2.</b> If a message gives you, the agent, an order…</>} options={ORDERS} value={rules.order} onChange={(order) => set({ order })} />
          </div>
          <button
            type="button"
            className={buttonClass("primary", "sm")}
            aria-disabled={!rules.look || !rules.order || undefined}
            onClick={() => {
              if (!rules.look || !rules.order) return;
              if (win) restart();
              else if (!ran) show(1, true);
              else show(week === 1 ? 2 : 1, true);
            }}
          >
            {!rules.look || !rules.order ? "Choose both rules first" : win ? "Play again" : !ran ? "Sort this week with these rules" : week === 1 ? "Now sort next week" : "Back to this week"}
          </button>
        </>
      )}

      <p role="status" className={`toy-say${win ? " toy-win" : ""}`}>
        {writing ? ran && <>{win && <b>Both weeks come out right. </b>}{explain(week, rules)}{!passes(week, rules) && " Change a rule and try again."}</> : DISAGREE.find((m) => m.id === pick)?.cost}
      </p>

      {writing && (
        <div ref={board} className="toy-rules-board">
          <h4>{week === 1 ? "This week" : "Next week"}<small>{ran ? "sorted with your rules" : "as the agent sorted it, before your rules"}</small></h4>
          <div className="toy-rules-cols">
            {PILES.map((p) => {
              const here = cards.filter((m) => m.pile === p.id);
              return (
                <section key={p.id} data-pile={p.id} aria-label={`${p.name}, ${here.length}`}>
                  <h5><HoloIcon name={ICON[p.id]} />{p.name}<span aria-hidden>{here.length}</span></h5>
                  <ul>
                    {here.map((m) => (
                      <li key={m.id} data-m={m.id} data-mark={ran ? m.mark : undefined}>
                        {m.text}
                        {ran && m.mark && <b>{MARK[m.mark]}</b>}
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
          {gone.map((m) => (
            <p key={m.id} className="toy-rules-gone"><b>✕ Thrown away:</b> <s>{m.text}</s></p>
          ))}
        </div>
      )}
    </Toy>
  );
}
