"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { breaks, dayCount, DAYS, daysFor, EVENTS, JANUARY, LINES, optionOf, play, runOn, say, SOURCES, type LineId, type Plan } from "./months-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./months.css";

const ICON: Record<LineId, HoloIconName> = { model: "brain", budget: "money", access: "lock", review: "eye", rules: "flag" };
const MONTHS = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan"];
const nameOf = (id: LineId) => LINES.find((l) => l.id === id)!.name;
const and = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** Event text with `[words](fact id)` turned into links to the source. */
function Linked({ text }: { text: string }) {
  return text.split(/(\[[^\]]+\]\([^)]+\))/).map((part, i) => {
    const m = part.match(/^\[(.+)\]\((.+)\)$/);
    if (!m) return part;
    return (
      <a key={i} href={SOURCES[m[2]]} target="_blank" rel="noopener noreferrer">
        {m[1].slice(0, m[1].lastIndexOf(" ") + 1)}
        <span className="whitespace-nowrap">
          {m[1].slice(m[1].lastIndexOf(" ") + 1)}
          <ExternalLink aria-hidden />
        </span>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  });
}

export function MonthsToy() {
  const [plan, setPlan] = useState<Partial<Plan>>({});
  const [open, setOpen] = useState<LineId | null>("model");
  /** How many events have happened. Null while you're writing. */
  const [shown, setShown] = useState<number | null>(null);
  /** The plan as it was the first time the months played. */
  const [first, setFirst] = useState<Plan | null>(null);
  /** Choices that broke in an earlier run, as "line:option". */
  const [broke, setBroke] = useState<Record<string, { date: string; text: string }>>({});
  const head = useRef<HTMLHeadingElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const focus = useRef(false);

  // The panel changes after each press, so keep the keyboard somewhere useful.
  useEffect(() => {
    if (focus.current) (head.current ?? main.current)?.focus();
    focus.current = false;
  }, [open, shown]);

  const full = LINES.every((l) => plan[l.id]) ? (plan as Plan) : null;
  const running = shown !== null && !!full;
  const ended = shown === JANUARY;
  const effects = full ? play(full) : [];
  const down = running ? breaks(full, shown) : {};
  const nDown = Object.keys(down).length;
  const days = daysFor(plan);
  const over = days - DAYS;
  const won = ended && !nDown && over <= 0;
  const line = LINES.find((l) => l.id === open);
  const lastBreak = running && !ended ? effects[shown - 1].filter((f) => f.broke) : [];

  function show(id: LineId | null) {
    focus.current = true;
    setOpen(id);
  }
  function choose(id: LineId, option: string) {
    const next = { ...plan, [id]: option };
    setPlan(next);
    // On to the next line that's empty, or that still says what broke last time.
    show(LINES.find((l) => l.id !== id && (!next[l.id] || broke[`${l.id}:${next[l.id]}`]))?.id ?? null);
  }
  function go() {
    if (!full) return;
    focus.current = true;
    setOpen(null);
    setFirst(first ?? full);
    setShown(runOn(full, shown ?? 0));
  }
  function rewrite() {
    if (!full) return;
    setBroke({ ...broke, ...Object.fromEntries(Object.entries(down).map(([id, b]) => [`${id}:${full[id as LineId]}`, b])) });
    setShown(null);
    // Nothing broke but it took too long: start with the line that takes the most days.
    const slowest = [...LINES].sort((a, b) => optionOf(b, full[b.id])!.days - optionOf(a, full[a.id])!.days)[0].id;
    show(LINES.find((l) => down[l.id])?.id ?? slowest);
  }
  function restart() {
    setPlan({});
    setFirst(null);
    setBroke({});
    setShown(null);
    show("model");
  }

  const month = !running ? 0 : ended ? 9 : +EVENTS[shown - 1].date.slice(5, 7) - 4;

  return (
    <Toy
      title="Can your plan last until January?"
      goal={
        <>
          Write the five lines, then let June to December happen. <b>Can you get all five to January, using no more than {DAYS} days of your team&apos;s time?</b>
        </>
      }
      note="The events are real, and each one links to its source. Your company, the days and what happens to your plan are made up."
    >
      <ol className="months-strip" aria-hidden="true">
        {MONTHS.map((m, i) => {
          const at = EVENTS.flatMap((e, k) => (running && k < shown && +e.date.slice(5, 7) - 4 === i ? effects[k] : []));
          const bad = at.some((f) => f.broke) || (i === 9 && ended && !won);
          const ok = !bad && (at.length > 0 || (i === 9 && won));
          return (
            <li key={m} data-past={(running && i <= month) || undefined} data-now={i === month || undefined} data-tone={bad ? "red" : ok ? "teal" : undefined}>
              <i>{bad ? "✕" : ok ? "✓" : ""}</i>
              {m}
            </li>
          );
        })}
      </ol>

      <div className="months">
        <section className="months-plan" aria-label="Your plan" data-won={won || undefined}>
          <h4>Our AI plan, {won ? "January 2027" : "April 2026"}</h4>
          <ol>
            {LINES.map((l) => {
              const o = optionOf(l, plan[l.id]);
              const b = running ? down[l.id] : broke[`${l.id}:${plan[l.id]}`];
              const old = won && first && first[l.id] !== plan[l.id] ? optionOf(l, first[l.id]) : undefined;
              const body = (
                <>
                  <HoloIcon name={ICON[l.id]} />
                  <span className="months-line">
                    <b>{l.name}</b>
                    {old && (
                      <del>
                        <span className="sr-only">You first wrote: </span>
                        {old.text}
                      </del>
                    )}
                    <span className={b ? "months-was" : o ? "" : "months-none"}>{o?.text ?? "Still to write"}</span>
                    {b ? <em>✕ Broke on {say(b.date)}</em> : ended ? <em>✓ Held</em> : null}
                  </span>
                </>
              );
              return (
                <li key={l.id} data-tone={b ? "red" : ended ? "teal" : undefined} data-open={open === l.id || undefined}>
                  {running ? (
                    <div>{body}</div>
                  ) : (
                    <button type="button" aria-current={open === l.id ? "step" : undefined} onClick={() => show(l.id)}>
                      {body}
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
          <div className="months-days" data-over={over > 0 || undefined}>
            <span aria-hidden="true">
              {Array.from({ length: Math.max(DAYS, days) }, (_, i) => (
                <i key={i} className={i >= days ? "" : i >= DAYS ? "is-over" : "is-on"} />
              ))}
            </span>
            <p>
              <b>
                {days} of {DAYS} days
              </b>
              {over > 0 && `, ${over} too many`}
            </p>
          </div>
        </section>

        <div className="months-side">
          {!running && line && (
            <>
              <h4 ref={head} tabIndex={-1}>
                {line.name}: {line.ask}
              </h4>
              <p className="months-about">{line.about}</p>
              <ul className="months-opts" aria-label={`Ways to write the ${line.name} line`}>
                {line.options.map((o) => {
                  const b = broke[`${line.id}:${o.id}`];
                  return (
                    <li key={o.id}>
                      <button type="button" aria-pressed={plan[line.id] === o.id} onClick={() => choose(line.id, o.id)}>
                        <span>{o.text}</span>
                        <small>{dayCount(o.days)}</small>
                        {b && (
                          <span className="months-tried">
                            <b>✕ Broke on {say(b.date)}.</b> {b.text}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          {!running && full && !line && <p className="months-ready">All five lines are written. You can still change one by choosing it in the plan.</p>}
          {full && (
            <button type="button" ref={main} className={buttonClass(won || (!running && line) ? "ghost" : "primary", "sm")} onClick={!running || !ended ? go : won ? restart : rewrite}>
              {!running ? "Let the months go by" : !ended ? "Keep going" : won ? "Start over" : "Rewrite the plan"}
            </button>
          )}
          <div role="status">
            {running && !ended && (
              <p className="months-stop">
                <b>{say(EVENTS[shown - 1].date)}:</b> your {and(lastBreak.map((f) => nameOf(f.line)))} {lastBreak.length > 1 ? "lines break" : "line breaks"}.
              </p>
            )}
            {ended && (
              <div className="months-end" data-tone={won ? "teal" : "amber"}>
                <HoloIcon name={won ? "flag" : "warning"} />
                <p>
                  {won ? (
                    <>
                      <b>Your plan made it to January.</b> None of the five lines guesses which model or price will win. Each one gives you a way to notice a change and deal with it.
                    </>
                  ) : (
                    <>
                      <b>{nDown ? nDown === 5 ? "All five lines broke." : `${["One", "Two", "Three", "Four"][nDown - 1]} of your five lines broke.` : "All five lines held, but you aren't ready."}</b>{" "}
                      {over > 0 && `Getting ready takes ${days} days, and your team only had ${DAYS}, so the engineers can't start in January. `}
                      {nDown ? "Look at why, then write something that could take the change." : "Look for a line that gets you the same protection in less time."}
                    </>
                  )}
                </p>
              </div>
            )}
          </div>
          {running && (
            <ol className="months-feed" reversed aria-label="What happened, newest first">
              {EVENTS.slice(0, shown)
                .map((e, i) => ({ e, fx: effects[i] }))
                .reverse()
                .map(({ e, fx }) => (
                  <li key={e.date} data-tone={fx.some((f) => f.broke) ? "red" : fx.length ? "teal" : undefined}>
                    {/* Only the event that just broke something is open, so the list stays short. */}
                    <details key={shown} open={e === EVENTS[shown - 1]}>
                      <summary>
                        <time dateTime={e.date}>{say(e.date)}</time>
                        <span className="months-what">{e.title}</span>
                        <b>
                          {fx.length ? fx.map((f) => `${f.broke ? "✕" : "✓"} ${nameOf(f.line)} ${f.broke ? "breaks" : "holds"}`).join(", ") : `${nameOf(e.hits[0].line)} had already broken`}
                        </b>
                      </summary>
                      <p>
                        <Linked text={e.text} />
                      </p>
                      {fx.map((f) => (
                        <p key={f.line} className="months-fx" data-tone={f.broke ? "red" : "teal"}>
                          {fx.length > 1 && <b>{nameOf(f.line)}: </b>}
                          {f.text}
                        </p>
                      ))}
                    </details>
                  </li>
                ))}
            </ol>
          )}
        </div>
      </div>
    </Toy>
  );
}
