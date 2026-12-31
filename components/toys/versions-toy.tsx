"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import {
  AT_DESK, CHANGES, clock, ending, EXTRA, isAdd, LOOKS, monday, MOMENTS, ROOM, SITUATION_IDS, SITUATIONS, VERSION_IDS, VERSIONS,
  type Appt, type ChangeId, type SituationId, type VersionId,
} from "./versions-model";
import { VersionScreen } from "./versions-screens";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./versions.css";

const GRADE = { good: ["✓", "went well"], slow: ["~", "slow"], bad: ["✕", "went wrong"] } as const;
const TONE = { good: "teal", slow: "amber", bad: "red" } as const;
const cell = (v: VersionId, s: SituationId) => `${v}:${s}`;

export function VersionsToy() {
  const [at, setAt] = useState<[VersionId, SituationId]>(["timeline", "quiet"]);
  const [seen, setSeen] = useState<string[]>([]);
  const [said, setSaid] = useState("");
  const [stage, setStage] = useState<"look" | "change" | "monday">("look");
  const [changes, setChanges] = useState<ChangeId[]>([]);
  /** The change whose effect the preview shows. */
  const [last, setLast] = useState<ChangeId | null>(null);
  const [moment, setMoment] = useState(0);
  const head = useRef<HTMLHeadingElement>(null);
  const focus = useRef(false);

  // Each press swaps the panel, so move the keyboard to the new one.
  useEffect(() => {
    if (focus.current) head.current?.focus();
    focus.current = false;
  }, [stage, moment]);

  const [version, situation] = at;
  const { name, the } = VERSIONS[version];
  const left = LOOKS - seen.length;
  const canSee = (v: VersionId, s: SituationId) => s === "quiet" || left > 0 || seen.includes(cell(v, s));

  function look(v: VersionId, s: SituationId) {
    if (!canSee(v, s)) return setSaid("You've used all your looks. You can go back to anything you've already opened.");
    if (s !== "quiet" && !seen.includes(cell(v, s))) setSeen([...seen, cell(v, s)]);
    setSaid("");
    setAt([v, s]);
  }
  function checkIn(a: Appt) {
    if (situation !== "packed") return setSaid(`You checked in ${a.who}.`);
    setSaid(
      a.id === AT_DESK.id
        ? `That's the right person. Alexander is checked in for ${clock(a.at)}.`
        : `You checked in ${a.who}, who's booked at ${clock(a.at)}. Alexander is still at the desk.`,
    );
  }
  function go(to: typeof stage) {
    focus.current = true;
    setSaid("");
    if (to === "monday") setMoment(0);
    setStage(to);
  }
  function toggle(c: ChangeId) {
    if (changes.includes(c)) {
      setSaid("");
      setLast(null);
      return setChanges(changes.filter((x) => x !== c));
    }
    if (changes.length === ROOM) return setSaid(`There's only time for ${ROOM} changes. Take one off first.`);
    setSaid("");
    setLast(c);
    setChanges([...changes, c]);
  }
  function restart() {
    focus.current = true;
    setAt(["timeline", "quiet"]);
    setSeen([]);
    setChanges([]);
    setLast(null);
    setMoment(0);
    setStage("look");
  }

  const results = monday(version, changes);
  const ended = moment === MOMENTS.length;
  const end = ending(version, changes);
  const preview = MOMENTS.find((m) => m.id === last) ?? MOMENTS[0];

  return (
    <Toy
      title="Which version would you take further?"
      goal={
        <>
          All three screens below really work, so press the buttons. <b>Pick one, choose what to change, and then watch Esme use it on a Monday morning.</b>
        </>
      }
      note="The clinic, the patients and what happens on Monday are made up."
    >
      <div className="versions">
        {stage === "look" && (
          <>
            <h4 ref={head} tabIndex={-1}>
              Look at them in different situations
            </h4>
            <p className="versions-p">
              Dana is waiting for your answer, so you have time for {LOOKS} looks. The quiet day is free, because you&apos;ve already seen it in the demo.
            </p>
            <table className="versions-map">
              <thead>
                <tr>
                  <td />
                  {SITUATION_IDS.map((s) => (
                    <th key={s} scope="col">
                      {SITUATIONS[s].short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {VERSION_IDS.map((v) => (
                  <tr key={v}>
                    <th scope="row">
                      {VERSIONS[v].name}
                      <small>{VERSIONS[v].idea}</small>
                    </th>
                    {SITUATION_IDS.map((s) => {
                      const on = version === v && situation === s;
                      const was = seen.includes(cell(v, s));
                      return (
                        <td key={s}>
                          <button
                            type="button"
                            aria-label={`${VERSIONS[v].name}, ${SITUATIONS[s].name}${was ? ", seen" : s === "quiet" ? ", free" : ""}`}
                            aria-current={on || undefined}
                            aria-disabled={!canSee(v, s) || undefined}
                            data-seen={was || undefined}
                            onClick={() => look(v, s)}
                          >
                            {on ? "●" : was ? "✓" : s === "quiet" ? "○" : canSee(v, s) ? "?" : "–"}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="versions-left">
              <span aria-hidden="true">
                {Array.from({ length: LOOKS }, (_, i) => (
                  <i key={i} data-on={i < left || undefined} />
                ))}
              </span>
              {left === 1 ? "1 look left" : `${left} looks left`}
            </p>
            <div className="versions-try">
              <b>
                {name}, {SITUATIONS[situation].name}
              </b>
              <p>{SITUATIONS[situation].try}</p>
            </div>
            <VersionScreen key={cell(version, situation)} version={version} view={SITUATIONS[situation]} label={`${name}, ${SITUATIONS[situation].name}`} onCheckIn={checkIn} />
          </>
        )}

        {stage === "change" && (
          <>
            <h4 ref={head} tabIndex={-1}>
              What would you change in {the}?
            </h4>
            <p className="versions-p">The engineers have time for {ROOM} changes before Esme starts using it on Monday. The screen shows each change as you choose it.</p>
            <div className="versions-two">
              <ul className="versions-opts" aria-label={`Changes, up to ${ROOM}`}>
                {CHANGES[version].map((c) => {
                  const on = changes.includes(c.id);
                  return (
                    <li key={c.id}>
                      <button type="button" aria-pressed={on} onClick={() => toggle(c.id)}>
                        <i aria-hidden="true">{on ? "✓" : ""}</i>
                        {c.text}
                      </button>
                    </li>
                  );
                })}
              </ul>
              <VersionScreen key={preview.id} version={version} view={preview.view} changes={changes} label={`${name} with your changes`} />
            </div>
          </>
        )}

        {stage === "monday" && !ended && (
          <>
            <h4 ref={head} tabIndex={-1}>
              Monday, {clock(MOMENTS[moment].view.now)}: {MOMENTS[moment].title}
            </h4>
            <div className="versions-two is-monday">
              <div>
                <ol className="versions-dots" aria-hidden="true">
                  {results.map((r, i) => (
                    <li key={r.id} data-tone={i <= moment ? TONE[r.grade] : undefined}>
                      {i <= moment ? GRADE[r.grade][0] : ""}
                    </li>
                  ))}
                </ol>
                <p className="versions-what" data-tone={TONE[results[moment].grade]}>
                  <b>
                    {GRADE[results[moment].grade][0]} {{ good: "This went well", slow: "This was slow", bad: "This went wrong" }[results[moment].grade]}
                  </b>
                  {results[moment].text}
                </p>
                <button type="button" className={buttonClass("primary", "sm")} onClick={() => { focus.current = true; setMoment(moment + 1); }}>
                  {moment < MOMENTS.length - 1 ? "Next" : "See how the morning went"}
                </button>
              </div>
              <VersionScreen key={moment} version={version} view={MOMENTS[moment].view} changes={changes} label={`${name} at ${clock(MOMENTS[moment].view.now)}`} />
            </div>
          </>
        )}

        {stage === "monday" && ended && (
          <>
            <div className="versions-end" data-tone={end.tone}>
              <HoloIcon name={end.won ? "flag" : "warning"} />
              <div>
                <h4 ref={head} tabIndex={-1}>
                  {end.title}
                </h4>
                <p>{end.text}</p>
                {changes.filter(isAdd).map((c) => (
                  <p key={c}>{EXTRA[c]}</p>
                ))}
                {end.won && <p>There&apos;s another version you could have defended. Do you think you could get that one through Monday too?</p>}
              </div>
            </div>
            <ul className="versions-sum" aria-label="Esme's Monday morning">
              {results.map((r, i) => (
                <li key={r.id} data-tone={TONE[r.grade]}>
                  <b>{GRADE[r.grade][0]}</b>
                  <span>
                    {MOMENTS[i].title}: <em>{GRADE[r.grade][1]}</em>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}

        <p role="status" className="versions-say">
          {said}
        </p>
        <div className="versions-acts">
          {stage === "look" && (
            <button type="button" className={buttonClass(seen.length ? "primary" : "ghost", "sm")} onClick={() => { setChanges([]); setLast(null); go("change"); }}>
              Take {the} further
            </button>
          )}
          {stage === "change" && (
            <>
              {changes.length > 0 && (
                <button type="button" className={buttonClass("primary", "sm")} onClick={() => go("monday")}>
                  Give it to Esme
                </button>
              )}
              <button type="button" className={buttonClass("ghost", "sm")} onClick={() => go("look")}>
                Look again
              </button>
            </>
          )}
          {stage === "monday" && ended && (
            <>
              {!end.won && (
                <button type="button" className={buttonClass(version === "timeline" ? "ghost" : "primary", "sm")} onClick={() => go("change")}>
                  Change something else
                </button>
              )}
              <button type="button" className={buttonClass(end.won || version === "timeline" ? "primary" : "ghost", "sm")} onClick={() => go("look")}>
                Pick another version
              </button>
              <button type="button" className={buttonClass("quiet", "sm")} onClick={restart}>
                Start over
              </button>
            </>
          )}
        </div>
      </div>
    </Toy>
  );
}
