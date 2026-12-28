"use client";

import { useEffect, useId, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { BUDGET, canChange, connected, duration, FIX, JOBS, mishaps, shown, slow, spent, START, SYSTEMS, WEEKS, wins, type JobId, type Limits, type Maker, type Setup, type SystemId } from "./hookup-model";
import { Segments, Toy } from "./toy";
import { usePlay } from "./use-play";
import "@/components/visuals/visuals.css";
import "./hookup.css";

const JOB_ICON: Record<JobId, HoloIconName> = { sales: "chart", rooms: "door", refunds: "money", contract: "note" };
const SYSTEM_ICON: Record<SystemId, HoloIconName> = { tickets: "database", calendar: "clock", files: "folder" };
const HOW = [
  { value: "paste", label: "Paste it in" },
  { value: "connect", label: "Connect" },
] as const;
const CAN = [
  { value: "change", label: "Read and change" },
  { value: "read", label: "Only read" },
] as const;

export function HookupToy() {
  const [s, setS] = useState<Setup>(START);
  const [ran, setRan] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const { t, play, jump } = usePlay(WEEKS, 6400, 0);
  const running = ran && t < WEEKS;
  const over = ran && !running;
  const win = over && wins(s);
  const on = connected(s);
  const wrong = mishaps(s);
  const total = spent(s, t);

  function press() {
    if (running) return jump(WEEKS);
    if (over) {
      setRan(false);
      return jump(0);
    }
    setRan(true);
    play();
  }
  // The setup and the month have different heights, so bring the top back into view.
  const before = useRef(ran);
  useEffect(() => {
    if (before.current !== ran && stage.current && stage.current.getBoundingClientRect().top < 0) stage.current.scrollIntoView({ block: "start" });
    before.current = ran;
  }, [ran]);

  return (
    <Toy
      title="Set up a month of work"
      goal={
        <>
          For each job, choose whether you&apos;ll paste in what the agent needs, or connect the agent so it can fetch it. A connection takes you about half an hour to check, set up and remove at the end of the month. <b>Can you get through the month in 2 hours or less, with nothing going wrong?</b>
        </>
      }
      note="The theater, Boxfern and the times are made up, and this is simplified: here, anything that could go wrong does."
    >
      <div ref={stage} className="toy-hookup">
        {ran ? (
          <>
            <p className="toy-hookup-total" data-tone={total > BUDGET ? "amber" : "teal"}>
              <span>Your time this month</span> <b>{duration(total)}</b> <span>{total > BUDGET ? "Over 2 hours" : "Within 2 hours"}</span>
            </p>
            <ul className="toy-hookup-key">
              <li data-kind="setup">Setting up</li>
              <li data-kind="copy">Copying</li>
              <li data-kind="ask">Asking the agent</li>
              <li data-kind="fix">Putting things right</li>
              <li>Each shape is 5 minutes</li>
            </ul>
            <ol className="toy-hookup-weeks">
              {Array.from({ length: WEEKS }, (_, w) => (
                <li key={w} data-on={t > w || undefined}>
                  <h4>Week {w + 1}</h4>
                  <div className="toy-hookup-sq" aria-hidden="true">
                    {shown(s, w, t).map((k, i) => (
                      <i key={i} data-kind={k} />
                    ))}
                  </div>
                  {t >= w + 1 &&
                    wrong.filter((m) => m.week === w).map((m) => (
                      <div key={m.id} className="toy-hookup-bad">
                        <HoloIcon name="warning" />
                        <p>
                          <b>{m.title}</b> {m.text}
                        </p>
                      </div>
                    ))}
                </li>
              ))}
            </ol>
          </>
        ) : (
          <>
            <ol className="toy-hookup-jobs">
              {JOBS.map((j) => (
                <li key={j.id} data-how={s.how[j.id]}>
                  <HoloIcon name={JOB_ICON[j.id]} />
                  <Segments
                    label={
                      <>
                        <b>{j.name}</b> <span>{j.text}</span>
                      </>
                    }
                    options={HOW}
                    value={s.how[j.id]}
                    onChange={(v) => setS({ ...s, how: { ...s.how, [j.id]: v } })}
                  />
                </li>
              ))}
            </ol>
            <h4>Your connections</h4>
            {on.length ? (
              <div className="toy-hookup-signs">
                {on.map((id) => (
                  <SignIn key={id} id={id} s={s} onLimits={(l) => setS({ ...s, limits: { ...s.limits, [id]: { ...s.limits[id], ...l } } })} onMaker={(maker) => setS({ ...s, maker })} />
                ))}
              </div>
            ) : (
              <p className="toy-hookup-none">None yet. The agent will only see what you paste in.</p>
            )}
          </>
        )}
      </div>

      <div className="toy-row">
        <button type="button" className={buttonClass("primary", "sm")} onClick={press}>
          {running ? "Skip to the end" : over ? (win ? "Try another setup" : "Change the setup") : "Start the month"}
        </button>
      </div>
      <div role="status" className="toy-hookup-end" data-tone={over ? (win ? "teal" : "amber") : undefined}>
        {over &&
          (win ? (
            <p>
              <b>The month took {duration(total)}, and nothing went wrong.</b> Two connections did three of the jobs, because you used the ticket one twice. Neither could change anything, and the calendar one only saw the studio. You pasted the contract, so there was no third connection to look after.
            </p>
          ) : (
            <>
              <p>
                <b>
                  The month took {duration(total)}, and {wrong.length === 0 ? "nothing" : wrong.length === 1 ? "one thing" : `${wrong.length} things`} went wrong.
                </b>{" "}
                {wrong.length > 0 && `You spent ${duration(wrong.length * FIX)} putting ${wrong.length === 1 ? "it" : "them"} right.`}
              </p>
              {slow(s).length > 0 && (
                <ul>
                  {slow(s).map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              )}
            </>
          ))}
      </div>
    </Toy>
  );
}

/** The choices you get when you sign in to one system. */
function SignIn({ id, s, onLimits, onMaker }: { id: SystemId; s: Setup; onLimits: (l: Partial<Limits>) => void; onMaker: (m: Maker) => void }) {
  const h = useId();
  const sys = SYSTEMS[id];
  const change = canChange(s, id);
  const { can, reach } = s.limits[id];
  return (
    <section aria-labelledby={h} className="toy-hookup-sign">
      <h5 id={h}>
        <HoloIcon name={SYSTEM_ICON[id]} /> {sys.name}
      </h5>
      {id === "tickets" && (
        <fieldset className="toy-rungs">
          <legend>Which one?</legend>
          <label>
            <input type="radio" name={h} checked={s.maker === "turbo"} onChange={() => onMaker("turbo")} />
            <b>Boxfern Turbo</b>
            <small>Made by nightowl_dev. Rated 4.9 out of 5. Ready in 5 minutes.</small>
          </label>
          <label>
            <input type="radio" name={h} checked={s.maker === "official"} onChange={() => onMaker("official")} />
            <b>Boxfern</b>
            <small>Made by Boxfern, the company that runs your ticket system.</small>
          </label>
        </fieldset>
      )}
      {id === "tickets" && s.maker === "turbo" ? (
        <p className="toy-hookup-fixed">Boxfern Turbo doesn&apos;t offer read-only access.</p>
      ) : (
        <Segments label="What can the agent do?" options={CAN} value={can} onChange={(v) => onLimits({ can: v })} />
      )}
      {sys.reach && (
        <Segments
          label="How much of it?"
          options={[{ value: "all", label: sys.reach.all }, { value: "some", label: sys.reach.some }]}
          value={reach}
          onChange={(v) => onLimits({ reach: v })}
        />
      )}
      <ul>
        <li>
          <HoloIcon name="person" />
          <span>Signs in as you</span>
        </li>
        <li>
          <HoloIcon name="eye" />
          <span>Can see {sys.sees[sys.reach ? reach : "all"]}</span>
        </li>
        <li data-tone={change ? "amber" : "teal"}>
          <HoloIcon name={change ? "tools" : "lock"} />
          <span>{change ? `Can change ${sys.changes}` : "Can't change anything"}</span>
        </li>
      </ul>
    </section>
  );
}
