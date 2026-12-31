"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import {
  ARRIVED, COUNTS, DECISIONS, IN_FRAME, LETTERS, MINUTES, monthOf, NOW, OUT_OF, SENT, TEAM, verdict, versusMonth, workChart,
  type ChartId, type DecisionId, type Settings, type Time, type Use, type Work,
} from "./frame-model";
import { Segments, Toy } from "./toy";
import "./frame.css";

const CHARTS: { id: ChartId; tab: string; ask: string }[] = [
  { id: "use", tab: "Who uses it", ask: "How many seats should you pay for?" },
  { id: "time", tab: "Time per question", ask: "Can you hire fewer helpers next spring?" },
  { id: "work", tab: "Work finished", ask: "If somebody else gets it, how much more will they finish?" },
];
type View = ChartId | "decide" | "end";
const at = (n: number) => `${n * 100}%`;

function Hidden({ from, to, label = "Not on the chart" }: { from: number; to: number; label?: string }) {
  return to - from > 0.001 ? <span className="frame-hide" style={{ left: at(from), right: at(1 - to) }}>{to - from > 0.24 && <em>{label}</em>}</span> : null;
}

/** Everybody at Pipkin, ten to a column. */
function Crowd({ use }: { use: Use }) {
  const wide = OUT_OF[use.outOf] / OUT_OF.staff, lit = COUNTS[use.counts];
  const groups: [string, number, number][] = [["Opened it", 50, 0], ["Seat, not opened", 70, 50], ["Grow and pack, no seat", 80, 120]];
  return (
    <div className="frame-plot is-crowd" aria-hidden="true">
      <div className="frame-dots">{Array.from({ length: OUT_OF.staff }, (_, i) => <i key={i} data-on={i < lit || undefined} />)}</div>
      <Hidden from={wide} to={1} />
      <span className="frame-edge" style={{ left: 0, right: at(1 - wide) }} />
      <div className="frame-under">
        {groups.map(([name, n, from]) => <span key={name} data-off={from >= OUT_OF[use.outOf] || undefined} style={{ flexBasis: at(n / OUT_OF.staff) }}><b>{n}</b> {name}</span>)}
      </div>
    </div>
  );
}

/** Minutes for each month, from two years ago to this August. */
function Line({ time }: { time: Time }) {
  const x = (i: number) => (i + 0.5) / MINUTES.length, y = (v: number) => 1 - v / 66;
  const from = versusMonth(time), left = time.start / MINUTES.length;
  const mark = (i: number, cls: string) => <span className={`frame-mark ${cls}`} style={{ left: at(x(i)), top: at(y(MINUTES[i])) }}><b>{MINUTES[i]}</b></span>;
  return (
    <div className="frame-plot is-line" aria-hidden="true">
      <span className="frame-spring" style={{ left: at(14 / 32), width: at(3 / 32) }} /><span className="frame-spring" style={{ left: at(26 / 32), width: at(3 / 32) }} />
      <span className="frame-word" style={{ left: at(LETTERS / 2 / 32), top: "32%" }}>Letters</span>
      {time.start <= 12 && <span className="frame-word" style={{ left: at(15.5 / 32), top: "22%" }}>Spring</span>}
      {time.start <= 24 && <span className="frame-word" style={{ left: at(27.5 / 32), top: "22%" }}>Spring</span>}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline points={MINUTES.map((v, i) => `${x(i) * 100},${y(v) * 100}`).join(" ")} />
        {from !== null && <path d={`M${x(from) * 100} ${y(MINUTES[from]) * 100}H${x(NOW) * 100}`} />}
      </svg>
      <Hidden from={0} to={left} />
      <span className="frame-edge" style={{ left: at(left), right: 0 }} />
      <span className="frame-came" style={{ left: at(x(ARRIVED)) }}>AI</span>
      {from !== null && mark(from, from === time.start ? "is-was is-edge" : "is-was")}
      {mark(NOW, "is-now")}
    </div>
  );
}

/** One bar for each of the 40 people who look after orders. */
function Bars({ work }: { work: Work }) {
  const tall = (v: number) => at(v / 13), wide = IN_FRAME[work.who] / TEAM.length, { now, was } = workChart(work);
  const never = work.versus === "never", split = IN_FRAME.tried / TEAM.length;
  const second = never && work.who !== "team";
  return (
    <div className="frame-plot is-bars" aria-hidden="true">
      <div className="frame-people">
        {TEAM.map((p, i) => (
          <i key={i} data-other={(second && i >= IN_FRAME.tried) || undefined}>
            <b style={{ height: tall(p.august) }} />
            {!never && i < IN_FRAME[work.who] && <u style={{ height: tall(p.march) }} />}
          </i>
        ))}
      </div>
      <Hidden from={wide} to={second ? split : 1} label={second ? "Not shown" : undefined} />
      <span className="frame-edge" style={{ left: 0, right: at(1 - wide) }} />
      {second && <span className="frame-edge is-other" style={{ left: at(split), right: 0 }} />}
      <span className="frame-avg" style={{ left: 0, width: at(wide), bottom: tall(now) }}><b>{now.toFixed(1)}</b></span>
      <span className="frame-avg is-was" style={{ left: second ? at(split) : 0, width: at(second ? 1 - split : wide), bottom: tall(was) }}><b>{was.toFixed(1)}</b></span>
      <div className="frame-under">
        {([["Still use it", 12, 0], ["Gave up", 8, 12], ["Never tried it", 20, 20]] as const).map(([name, n, from]) => (
          <span key={name} data-off={(from >= IN_FRAME[work.who] && !(second && from === 20)) || undefined} style={{ flexBasis: at(n / TEAM.length) }}><b>{n}</b> {name}</span>
        ))}
      </div>
    </div>
  );
}

function Seats({ seats, used }: { seats: number; used: number }) {
  return (
    <div className="frame-seats">
      <div aria-hidden="true">{Array.from({ length: 120 }, (_, i) => <i key={i} data-paid={i < seats || undefined} data-on={i < used || undefined} />)}</div>
      <p><b>{seats}</b> seats paid for, <b>{used}</b> in use</p>
    </div>
  );
}

export function FrameToy() {
  const [s, setS] = useState<Settings>(SENT);
  const [view, setView] = useState<View>("use");
  /** Charts you've used with the settings they have now. */
  const [used, setUsed] = useState<ChartId[]>([]);
  const [pick, setPick] = useState<DecisionId | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const result = useRef<HTMLHeadingElement>(null);

  const fairOnes = CHARTS.filter((c) => used.includes(c.id) && verdict(c.id, s).fair);
  const allFair = fairOnes.length === CHARTS.length;
  const chart = CHARTS.find((c) => c.id === view);
  const v = chart && verdict(chart.id, s);
  const shown = chart && used.includes(chart.id);
  const end = DECISIONS.find((d) => d.id === pick);

  const go = (to: View, focus = head, also?: () => void) => {
    flushSync(() => {
      also?.();
      setView(to);
    });
    focus.current?.focus({ preventScroll: true });
    focus.current?.scrollIntoView({ block: "nearest" });
  };
  function set<K extends ChartId>(id: K, part: Partial<Settings[K]>) {
    setS({ ...s, [id]: { ...s[id], ...part } });
    setUsed(used.filter((u) => u !== id));
  }
  const next = CHARTS.find((c) => !fairOnes.includes(c) && c.id !== view);

  return (
    <Toy
      title="Pull the frame back"
      goal={
        <>
          The bright frame is what each chart shows you. Change what&apos;s in it, and what it&apos;s compared with, and watch the headline. <b>Make all three charts fair to the question you need answered, then decide about the seats.</b>
        </>
      }
      note="Pipkin and all of its numbers are made up."
    >
      <div className="frame-tabs" role="group" aria-label="Charts">
        {CHARTS.map((c) => {
          const state = !used.includes(c.id) ? "As it is" : verdict(c.id, s).fair ? "✓ Fair" : "✕ Misleads";
          return (
            <button key={c.id} type="button" aria-pressed={view === c.id} onClick={() => setView(c.id)} data-state={used.includes(c.id) ? (verdict(c.id, s).fair ? "fair" : "bad") : undefined}>
              {c.tab} <small>{state}</small>
            </button>
          );
        })}
      </div>

      {chart && v && (
        <>
          <h4 ref={head} tabIndex={-1} className="frame-ask"><small>You need to know</small> {chart.ask}</h4>
          <div className="frame-card">
            <div role="status" className="frame-head">
              <p><b>{v.headline}</b></p>
              <p>{v.small}</p>
            </div>
            {view === "use" && <Crowd use={s.use} />}
            {view === "time" && <Line time={s.time} />}
            {view === "work" && <Bars work={s.work} />}
          </div>
          <p className="frame-key" aria-hidden="true">
            {view === "use" && <><span><i className="is-on" /> Counts as using it</span><span><i /> Doesn&apos;t</span></>}
            {view === "time" && <span>Minutes to answer one gardener&apos;s question, month by month. AI marks when the assistant arrived</span>}
            {view === "work" && <span>Each bar is one person: problem orders put right in a day{s.work.versus === "march" && <>. The dashes are March</>}</span>}
          </p>

          <div className="frame-ctl">
            {view === "use" && (
              <>
                <Segments label="Out of what?" value={s.use.outOf} onChange={(outOf) => set("use", { outOf })} options={[{ value: "opened", label: "People who opened it" }, { value: "seat", label: "People with a seat" }, { value: "staff", label: "Everybody at Pipkin" }]} />
                <Segments label="What counts as using it?" value={s.use.counts} onChange={(counts) => set("use", { counts })} options={[{ value: "once", label: "Once in August" }, { value: "weekly", label: "Every week" }, { value: "daily", label: "Every day" }]} />
              </>
            )}
            {view === "time" && (
              <>
                <div>
                  <label className="toy-seg-l" htmlFor="frame-start">Since when? <span>{monthOf(s.time.start)}</span></label>
                  <input id="frame-start" type="range" min={0} max={ARRIVED} value={s.time.start} aria-valuetext={monthOf(s.time.start)} onChange={(e) => set("time", { start: +e.target.value })} />
                </div>
                <Segments label="Compared with what?" value={s.time.versus} onChange={(versus) => set("time", { versus })} options={[{ value: "first", label: "The first month shown" }, { value: "last", label: "Last August" }]} />
              </>
            )}
            {view === "work" && (
              <>
                <Segments label="Who's in it?" value={s.work.who} onChange={(who) => set("work", { who })} options={[{ value: "kept", label: "People who still use it" }, { value: "tried", label: "Everybody who tried it" }, { value: "team", label: "The whole team" }]} />
                <Segments label="Compared with what?" value={s.work.versus} onChange={(versus) => set("work", { versus })} options={[{ value: "never", label: "People who never tried it" }, { value: "march", label: "The same people in March" }]} />
              </>
            )}
          </div>

          {!shown && <div className="toy-row"><button type="button" className={buttonClass("primary", "sm")} onClick={() => go(chart.id, result, () => setUsed([...used, chart.id]))}>Decide with this chart</button></div>}
          {shown && (
            <div className="frame-end" data-tone={v.fair ? "teal" : "amber"}>
              <h4 ref={result} tabIndex={-1}>{v.fair ? "That's a fair chart" : "That would mislead you"}</h4>
              <p><b>What you&apos;d think:</b> {v.think}</p>
              <p><b>{v.fair ? "What it still doesn't show:" : "What it leaves out:"}</b> {v.why}</p>
              {v.fair && (
                <div className="toy-row">
                  {allFair || !next ? <button type="button" className={buttonClass("primary", "sm")} onClick={() => go("decide")}>Decide about the seats</button> : <button type="button" className={buttonClass("primary", "sm")} onClick={() => go(next.id)}>Next chart</button>}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {view === "decide" && (
        <>
          <h4 ref={head} tabIndex={-1} className="frame-ask"><small>All three charts are fair</small> What do you tell the company that sells the assistant?</h4>
          <ul className="frame-found">{CHARTS.map((c) => <li key={c.id}><b>{verdict(c.id, s).headline}</b> <span>{verdict(c.id, s).small}</span></li>)}</ul>
          <fieldset className="toy-rungs">
            <legend className="sr-only">Your decision</legend>
            {DECISIONS.map((d) => (
              <label key={d.id}>
                <input type="radio" name="frame-decision" checked={pick === d.id} onChange={() => setPick(d.id)} />
                <span>{d.name}{d.cost > 0 && d.id !== "lot" && <>, ${d.cost.toLocaleString("en-US")}</>}</span>
                <small>{d.hint}</small>
              </label>
            ))}
          </fieldset>
          <div className="toy-row"><button type="button" className={buttonClass("primary", "sm")} disabled={!pick} onClick={() => go("end")}>Go to next August</button></div>
        </>
      )}

      {view === "end" && end && (
        <div className="frame-end" data-tone={end.good ? "teal" : "red"}>
          <h4 ref={head} tabIndex={-1}>{end.title}</h4>
          <Seats seats={end.seats} used={end.used} />
          <p>{end.text}</p>
          <p><b>{end.price}</b></p>
          {end.good && <p>{end.id === "fifty" ? "There's another good decision, which costs more and tells you more." : "There's another good decision, which costs less and tells you less."}</p>}
          <div className="toy-row">
            <button type="button" className={buttonClass("primary", "sm")} onClick={() => go("decide")}>Decide again</button>
            <button type="button" className={buttonClass("ghost", "sm")} onClick={() => go("use", head, () => { setS(SENT); setUsed([]); setPick(null); })}>Start over</button>
          </div>
        </div>
      )}
    </Toy>
  );
}
