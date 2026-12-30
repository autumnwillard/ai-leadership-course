"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { apply, BUDGET, CASES, daysLeft, EMPTY, FIXES, held, nextMonth, price, type Fix } from "./fixes-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./fixes.css";

const ICON: Record<Fix, HoloIconName> = { tell: "note", lookup: "search", tool: "plug", train: "brain" };
const plural = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

export function FixesToy() {
  const [plan, setPlan] = useState(EMPTY);
  const [at, setAt] = useState(0);
  const [opened, setOpened] = useState<string[]>([]);
  const [later, setLater] = useState(false);
  const panel = useRef<HTMLHeadingElement>(null);
  const given = useRef<HTMLHeadingElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const goTo = useRef<"panel" | "given" | "result" | null>(null);

  // On a phone the answer can be below the button that changed it, so bring it into view.
  useEffect(() => {
    if (goTo.current === "result") result.current?.scrollIntoView({ block: "nearest" });
    if (goTo.current === "panel") panel.current?.focus();
    if (goTo.current === "given") given.current?.focus();
    goTo.current = null;
  });

  const c = CASES[at];
  const { now } = plan[c.id];
  const left = daysLeft(plan);
  const good = held(plan);
  const won = later && good === CASES.length;
  const isOpen = opened.includes(c.id);
  const effect = now && c.fixes[now];
  const rightToday = (k: (typeof CASES)[number]) => !!plan[k.id].now && k.fixes[plan[k.id].now!].ok;
  const next = CASES.findIndex((k) => !rightToday(k));

  function open(i: number) {
    setAt(i);
    goTo.current = "panel";
  }
  function month() {
    if (later) {
      setPlan(EMPTY);
      setAt(0);
    }
    setLater(!later);
    goTo.current = later ? "panel" : "result";
  }

  return (
    <Toy
      title="Fix four wrong answers"
      goal={
        <>
          Larkspur&apos;s AI assistant gave these four answers last week, and all of them are wrong. For each one, look at what the assistant was given and choose what to change. You have {BUDGET} working days. <b>Can you get all four right, and still right next month?</b>
        </>
      }
      note="The answers, prices and numbers of days are made up. Real fixes can take more or less time than this."
    >
      <div className="fixes" data-won={won || undefined}>
        <div className="fixes-days" data-tone={left < 4 ? "amber" : undefined}>
          <p>
            <b>{plural(left)}</b> left of {BUDGET}
          </p>
          <div aria-hidden="true">
            {Array.from({ length: BUDGET }, (_, i) => (
              <i key={i} data-used={i >= left || undefined} />
            ))}
          </div>
        </div>

        {!later && (
          <>
            <ul className="fixes-tabs" aria-label="The four answers">
              {CASES.map((k, i) => {
                const ok = rightToday(k);
                return (
                  <li key={k.id}>
                    <button type="button" aria-pressed={i === at} data-tone={ok ? "teal" : "red"} onClick={() => setAt(i)}>
                      <HoloIcon name={ok ? "check" : "cross"} />
                      <span>
                        {k.name}
                        <small>{ok ? "Right today" : "Wrong"}</small>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="fixes-panel">
              <h4 ref={panel} tabIndex={-1}>
                {c.name}
              </h4>
              <div className="fixes-chat">
                <p className="fixes-say" data-tone="azure">
                  <small>{c.who} asked</small>
                  {c.ask}
                </p>
                <p className="fixes-say is-ai" data-tone="red">
                  <small>The assistant said</small>
                  {c.reply}
                </p>
              </div>
              <p className="fixes-truth">
                <b>What&apos;s true:</b> {c.truth}
              </p>

              {!isOpen ? (
                <button
                  type="button"
                  className={buttonClass("primary", "sm")}
                  onClick={() => {
                    setOpened([...opened, c.id]);
                    goTo.current = "given";
                  }}
                >
                  See what it was given
                </button>
              ) : (
                <>
                  <h4 ref={given} tabIndex={-1} className="fixes-given">
                    What it had when it answered
                  </h4>
                  <ul className="fixes-trays">
                    {FIXES.map((f) => {
                      const cost = price(plan, c.id, f.id);
                      const on = now === f.id;
                      const short = cost > left;
                      return (
                        <li key={f.id} data-on={on || undefined}>
                          <h5>
                            <HoloIcon name={ICON[f.id]} />
                            {f.name}
                          </h5>
                          <p>{c.given[f.id]}</p>
                          {on && (
                            <p className="fixes-new">
                              <b>New:</b> {c.fixes[f.id].adds}
                            </p>
                          )}
                          <button
                            type="button"
                            aria-pressed={on}
                            disabled={short}
                            onClick={() => {
                              setPlan(apply(plan, c.id, f.id));
                              goTo.current = "result";
                            }}
                          >
                            <b>{f.does}</b>
                            <small>{on ? "In place" : short ? `Needs ${plural(cost)}` : cost ? plural(cost) : "Already built"}</small>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </div>
          </>
        )}

        <div ref={result} className="fixes-result">
          <div role="status">
            {later ? (
              <p className="fixes-sum" data-tone={won ? "teal" : "amber"}>
                <HoloIcon name={won ? "flag" : "warning"} />
                <span>
                  <b>
                    A month later, {good} of the 4 answers {good === 1 ? "is" : "are"} right.
                  </b>{" "}
                  {won
                    ? "Each fix gave the assistant what it was missing, so it could keep up when things changed."
                    : "Some things changed at Larkspur, and customers asked the same questions again."}
                </span>
              </p>
            ) : (
              isOpen &&
              effect && (
                <p className="fixes-say is-ai" key={now} data-tone={effect.ok ? "teal" : "red"}>
                  <small>
                    <HoloIcon name={effect.ok ? "check" : "cross"} />
                    You ask again today. {effect.ok ? "It's right:" : "That doesn't help the customer:"}
                  </small>
                  {effect.today}
                </p>
              )
            )}
          </div>
          {later && (
            <ul className="fixes-later">
              {CASES.map((k) => {
                const r = nextMonth(k, plan[k.id].now);
                return (
                  <li key={k.id} data-tone={r.holds ? "teal" : "red"}>
                    <h4>
                      <HoloIcon name={r.holds ? "check" : "cross"} />
                      <span>
                        {k.name}
                        <small>{r.holds ? "Still right" : r.was ? "Right last month, wrong now" : "Never fixed"}</small>
                      </span>
                    </h4>
                    <p>
                      <b>What changed:</b> {k.change}
                    </p>
                    <p className="fixes-say is-ai">
                      <small>The assistant says</small>
                      {r.reply}
                    </p>
                    <p>
                      <b>Why:</b> {r.why}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="fixes-go">
          {!later && rightToday(c) && next >= 0 && (
            <button type="button" className={buttonClass("primary", "sm")} onClick={() => open(next)}>
              Go to the next answer
            </button>
          )}
          <button type="button" className={buttonClass(later || next < 0 ? "primary" : "ghost", "sm")} onClick={month}>
            {!later ? "Skip to next month" : won ? "Play it again" : "Go back and try again"}
          </button>
        </div>
      </div>
    </Toy>
  );
}
