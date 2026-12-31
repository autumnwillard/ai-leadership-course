"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { DAYS, daysFor, LAST_MONTH, nextMonth, PATIENCE, pickOf, START, TOPICS, topicOf, verdict, type Fate, type Picks, type TopicId, type Verdict } from "./comments-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./comments.css";

const ICON: Record<TopicId, HoloIconName> = { log: "lock", time: "clock", skip: "check", name: "note", why: "speech" };
const LOOK: Record<Verdict | Fate, { tone?: string; mark: string; label: string }> = {
  never: { tone: "cyan", mark: "—", label: "Can't be written anymore" },
  caught: { tone: "teal", mark: "✓", label: "Stopped" },
  missed: { mark: "○", label: "Left for Lena" },
  lena: { mark: "L", label: "Lena spotted it" },
  through: { mark: "", label: "Let through" },
  alarm: { tone: "amber", mark: "!", label: "Blocked by mistake" },
  out: { tone: "red", mark: "✕", label: "Went out to clinics" },
};
const KEY: { fate: Fate; text: string }[] = [
  { fate: "caught", text: "stopped by a check" },
  { fate: "never", text: "couldn't be written" },
  { fate: "lena", text: "Lena spotted it" },
  { fate: "alarm", text: "good change, blocked" },
  { fate: "out", text: "mistake that went out" },
];
const days = (n: number) => `${n === 0.5 ? "half a" : String(n).replace(".5", "½")} day${n > 1 ? "s" : ""}`;
const some = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const LAST_BAD = LAST_MONTH.filter((c) => c.bad).length;

export function CommentsToy() {
  const [picks, setPicks] = useState<Picks>(START);
  const [open, setOpen] = useState<TopicId>("log");
  const [ran, setRan] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  const focus = useRef(false);
  const uid = useId();

  // The panel changes after a press, so keep the keyboard at the top of it.
  useEffect(() => {
    if (focus.current) head.current?.focus();
    focus.current = false;
  }, [open, ran]);

  const topic = topicOf(open);
  const at = TOPICS.indexOf(topic);
  const used = daysFor(picks);
  const over = used - DAYS;
  const last = LAST_MONTH.map((change) => ({ change, v: verdict(change, picks) }));
  const tally = (v: Verdict) => last.filter((l) => l.v === v).length;
  const month = ran ? nextMonth(picks) : null;

  function show(id: TopicId) {
    focus.current = true;
    setOpen(id);
  }
  function run(on: boolean) {
    focus.current = true;
    setRan(on);
  }

  return (
    <Toy
      title="Lena's five repeated comments"
      goal={
        <>
          Choose what to do about each comment. The changes from last month show you what each check would have stopped. Then turn your choices on for next month.{" "}
          <b>Can you keep the costly mistakes away from clinics, without annoying the team so much that they switch your checks off?</b>
        </>
      }
      note="The comments, the changes and the days are made up. Each check really does look at the code you see."
    >
      <div className="comments-top">
        <p>
          <b>
            {String(used).replace("0.5", "½").replace(".5", "½")} of {DAYS} days used
          </b>
          {over > 0 && <strong>, {days(over)} too many</strong>}
        </p>
        <span className="comments-days" aria-hidden="true">
          {Array.from({ length: Math.max(DAYS * 2, used * 2) }, (_, i) => (
            <i key={i} className={i >= used * 2 ? "" : i >= DAYS * 2 ? "is-over" : "is-on"} />
          ))}
        </span>
      </div>

      {!month && (
        <div className="comments">
          <ul className="comments-list" aria-label="Lena's comments">
            {TOPICS.map((t) => {
              const n = LAST_MONTH.filter((c) => c.topic === t.id && c.bad).length;
              const o = pickOf(picks, t.id);
              return (
                <li key={t.id}>
                  <button type="button" aria-current={open === t.id ? "step" : undefined} onClick={() => show(t.id)} data-tone={o.never ? "cyan" : o.stops ? "teal" : undefined}>
                    <HoloIcon name={ICON[t.id]} />
                    <span>
                      <b>{t.name}</b>
                      <small>
                        {n} times. {o.never ? "Made impossible" : o.stops ? "Check on" : "Left for Lena"}
                      </small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="comments-panel">
            <h4 ref={head} tabIndex={-1}>
              “{topic.says}”
            </h4>
            <p className="comments-about">{topic.about}</p>
            <fieldset>
              <legend>What will you do about it?</legend>
              {topic.options.map((o) => (
                <label key={o.id}>
                  <input type="radio" name={`${uid}-${topic.id}`} checked={picks[topic.id] === o.id} onChange={() => setPicks({ ...picks, [topic.id]: o.id })} />
                  <span>{o.text}</span>
                  <small>{o.days ? days(o.days) : "no time"}</small>
                </label>
              ))}
            </fieldset>
            <div className="comments-code">
              {[true, false].map((bad) => (
                <div key={String(bad)}>
                  <p>{bad ? "Last month's mistakes" : "Last month's good changes"}</p>
                  <ul>
                    {last
                      .filter((l) => l.change.topic === topic.id && l.change.bad === bad)
                      .map(({ change, v }) => (
                        <li key={change.code} data-tone={LOOK[v].tone}>
                          <i aria-hidden="true">{LOOK[v].mark}</i>
                          <div>
                            <code>{change.code}</code>
                            <p>
                              {(topic.id === "time" || topic.id === "skip") && `In ${change.where}. `}
                              {change.about} <b>{LOOK[v].label}.</b>
                            </p>
                          </div>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
            {at < TOPICS.length - 1 && (
              <Button size="sm" variant="ghost" onClick={() => show(TOPICS[at + 1].id)}>
                Next comment
              </Button>
            )}
          </div>
        </div>
      )}

      {month && (
        <div className="comments-month">
          <h4 ref={head} tabIndex={-1}>
            What happened next month
          </h4>
          <ol className="comments-weeks">
            {month.weeks.map((w, i) => (
              <li key={i}>
                <b>Week {i + 1}</b>
                <span className="comments-sq" aria-hidden="true">
                  {w.fates.map((f, k) => (
                    <i key={k} data-tone={LOOK[f.fate].tone} data-lena={f.fate === "lena" || undefined}>
                      {LOOK[f.fate].mark}
                    </i>
                  ))}
                </span>
                <ul>
                  {w.fates
                    .filter((f) => f.fate === "out" || f.fate === "alarm")
                    .map((f) => (
                      <li key={f.change.code} data-tone={LOOK[f.fate].tone}>
                        <b>{LOOK[f.fate].label}:</b> <code>{f.change.code}</code>
                        {w.off === f.change && <strong>That was one too many. The team switched your checks off.</strong>}
                      </li>
                    ))}
                  {w.fates.every((f) => f.fate !== "out" && f.fate !== "alarm") && <li>A quiet week.</li>}
                </ul>
              </li>
            ))}
          </ol>
          <ul className="comments-key" aria-hidden="true">
            {KEY.filter((k) => month.weeks.some((w) => w.fates.some((f) => f.fate === k.fate))).map((k) => (
              <li key={k.fate} className="comments-sq">
                <i data-tone={LOOK[k.fate].tone} data-lena={k.fate === "lena" || undefined}>
                  {LOOK[k.fate].mark}
                </i>
                {k.text}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div role="status">
        {!month ? (
          <p className="comments-sum">
            On last month&apos;s changes, your choices stop <b>{tally("caught") + tally("never")} of {LAST_BAD} mistakes</b> and block <b>{some(tally("alarm"), "good change")}</b>.
          </p>
        ) : (
          <div className="comments-end" data-tone={month.win ? "teal" : "red"}>
            <HoloIcon name={month.win ? "flag" : "warning"} />
            <div>
              <p>
                <b>
                  {month.win
                    ? "No costly mistake reached a clinic, and your checks are still on."
                    : month.harms.length
                      ? `${month.harms.length === 1 ? "One kind" : month.harms.length === 2 ? "Two kinds" : "All three kinds"} of costly mistake reached clinics.`
                      : "Nothing costly reached a clinic, but nobody uses your checks anymore."}
                </b>
              </p>
              <ul>
                {month.harms.map((t) => (
                  <li key={t.id}>{t.harm}</li>
                ))}
                {!month.on && <li>Your checks blocked {PATIENCE + 1} good changes, and the team stopped trusting them. After that, every mistake was left for Lena, except any you&apos;d made impossible.</li>}
                {month.harms.length > 0 && <li>Lena has time for two of these comments a week. They spotted {month.lena}, in the order they came in.</li>}
                {month.win && (
                  <>
                    <li>
                      It took {days(used)} of work, and {some(month.alarms, "good change was", "good changes were")} blocked by mistake.
                      {month.alarms === PATIENCE && " One more, and the team would have switched the checks off, so fix the noisiest one soon."}
                    </li>
                    {picks.time === "exact" ? (
                      <li>One wrong time was in a folder that your check doesn&apos;t look in. Lena spotted it, but that used up their time, and a feature that no clinic needed went out.</li>
                    ) : (
                      <li>With one way to set a time, that mistake is gone for good. Lena had time to ask about both features that no clinic needed.</li>
                    )}
                    {picks.log === "never" && <li>The log now hides private details, whatever anybody sends it. There&apos;s nothing to switch off.</li>}
                    <li>There are two other ways to do this, with different costs. Can you find one?</li>
                  </>
                )}
              </ul>
            </div>
          </div>
        )}
      </div>

      <div className="toy-row">
        {month ? (
          <Button size="sm" variant={month.win ? "ghost" : "primary"} onClick={() => run(false)}>
            Change your choices
          </Button>
        ) : (
          <>
            <Button size="sm" disabled={over > 0} onClick={() => run(true)}>
              Turn them on for next month
            </Button>
            {over > 0 && <span className="text-dim">You only have {DAYS} days. Choose something quicker first.</span>}
          </>
        )}
      </div>
    </Toy>
  );
}
