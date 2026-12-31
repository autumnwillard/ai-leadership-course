"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { basis, BEFORE, build, DAYS, daysLeft, DIRS, HARD, HARDS, ideas, known, LESSONS, listen, real, RULES, rules, SOURCES, START, stop, tried, tryOut, VISITS, WAYS, type Case, type Dir, type End, type Fate, type Hard, type Kind, type Rule, type SourceId, type Test, type Way } from "./sickday-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./sickday.css";

type Phase = "listen" | "try" | "write" | "end";
const TOP: Record<Phase, string> = { listen: "Step 1. Find out what happens on a sick day", try: "Step 2. Make something and try it", write: "Step 3. Write the spec", end: "" };
const ICON: Record<Kind, HoloIconName> = { plain: "person", soon: "clock", wait: "flag", silent: "speech", pair: "people" };
const ids = <T extends string>(o: Record<T, unknown>) => Object.keys(o) as T[];
const days = (n: number) => (n ? `${n} ${n === 1 ? "day" : "days"}` : "No time");

export function SickDayToy() {
  const [phase, setPhase] = useState<Phase>("listen");
  const [c, setC] = useState<Case>(START);
  const [way, setWay] = useState<Way | null>(null);
  const [end, setEnd] = useState<End | null>(null);
  const top = useRef<HTMLHeadingElement>(null);
  const news = useRef<HTMLHeadingElement>(null);
  const [last, setLast] = useState<SourceId | null>(null);
  const uid = useId();
  const left = daysLeft(c);
  const can = ideas(c);

  function go(to: Phase, e: End | null = null) {
    flushSync(() => { setPhase(to); setEnd(e); setWay(null); });
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "start" });
  }
  function show(change: () => void) {
    flushSync(change);
    news.current?.focus({ preventScroll: true });
    news.current?.scrollIntoView({ block: "nearest" });
  }
  const stopHere = <Button size="sm" variant="ghost" onClick={() => go("end", stop(c))}>Stop the project here</Button>;

  return (
    <Toy
      title="One sick day"
      goal={
        <>
          You have six days, and listening and trying things out both use them up. The picture shows the twelve patients who were booked on one sick day, and it fills in as you learn about them. <b>Can you get all twelve told in time, or show that this isn&apos;t worth building?</b>
        </>
      }
      note="Larkspur, the clinics, the people and all the numbers are invented."
    >
      <div className="sickday">
        <div className="sickday-top">
          <h4 ref={top} tabIndex={-1}>{end ? (end.built ? "A Tuesday in March, at Quarry Lane Physio" : "You stop the project") : TOP[phase]}</h4>
          {!end && (
            <p>
              <b>{left} of {DAYS} days left</b>
              <span aria-hidden="true">{Array.from({ length: DAYS }, (_, i) => <i key={i} data-used={i >= left || undefined} />)}</span>
            </p>
          )}
        </div>
        {end && <p role="status" className="sickday-title" data-tone={end.good ? "teal" : "amber"}><HoloIcon name={end.good ? "check" : "warning"} /><b>{TITLE[end.kind]}</b></p>}
        <Picture c={c} phase={phase} end={end} />

        {phase === "listen" && (
          <>
            <p>Who do you want to hear from? You can&apos;t get to everybody.</p>
            <ul className="sickday-who">
              {SOURCES.map((s) => {
                const heard = c.heard.includes(s.id);
                return (
                  <li key={s.id} data-heard={heard || undefined}>
                    <div>
                      <h5 ref={last === s.id ? news : undefined} tabIndex={heard ? -1 : undefined}>{s.who}</h5>
                      <small>{s.what}</small>
                    </div>
                    {!heard && <Button size="sm" variant="secondary" disabled={s.days > left} aria-label={`${s.days ? "Spend a day" : "Read it"}: ${s.who}`} onClick={() => show(() => { setC(listen(c, s.id)); setLast(s.id); })}>{s.days ? "Spend a day" : "Read it"}</Button>}
                    {heard && (
                      <div className="sickday-said">
                        {s.says.map((t) => <p key={t}>{t}</p>)}
                        <p className="sickday-dim">{s.note}</p>
                        {(s.learn.length > 0 || s.idea) && (
                          <ul className="sickday-new">
                            {s.learn.map((k) => <li key={k}><HoloIcon name={ICON[k]} />{HARD[k].fact}</li>)}
                            {s.idea && <li data-idea><HoloIcon name="brain" />This gives you an idea for something to make: {DIRS[s.idea].name.toLowerCase()}.</li>}
                          </ul>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="toy-row">
              <Button size="sm" onClick={() => go("try")}>Make something</Button>
              {stopHere}
            </div>
          </>
        )}

        {phase === "try" && (
          <>
            {c.tests.length > 0 && (
              <ol className="sickday-tests">
                {c.tests.map((t, i) => (
                  <li key={i}>
                    <h5 ref={i === c.tests.length - 1 ? news : undefined} tabIndex={-1}>{DIRS[t.dir].name}: {WAYS[t.way].name.toLowerCase()}</h5>
                    {story(t).map((p) => <p key={p}>{p}</p>)}
                  </li>
                ))}
              </ol>
            )}
            <Choice name={`${uid}dir`} legend="What will you make?" value={c.dir} onChange={(dir) => setC({ ...c, dir, spec: {} })} options={can.map((d) => ({ id: d, name: DIRS[d].name, text: DIRS[d].text }))} />
            {can.length < 3 && <p className="sickday-dim">{can.length === 1 ? "The button was Jordan's idea. You haven't heard anything yet that would give you a different one." : "Somebody you haven't heard from could give you another idea."}</p>}
            {left > 0 && <Choice name={`${uid}way`} legend="How will you try it?" value={way} onChange={setWay} options={ids(WAYS).map((w) => ({ id: w, name: WAYS[w].name, text: WAYS[w].text, note: days(WAYS[w].days), off: WAYS[w].days > left }))} />}
            <div className="toy-row">
              {left > 0 && <Button size="sm" variant="secondary" disabled={!c.dir || !way} onClick={() => show(() => { setC(tryOut(c, way!)); setWay(null); })}>Try it</Button>}
              <Button size="sm" disabled={!c.dir} onClick={() => go("write")}>Go on to the spec</Button>
            </div>
            <div className="toy-row">
              {left > 0 && <Button size="sm" variant="ghost" onClick={() => go("listen")}>Listen to somebody else</Button>}
              {stopHere}
            </div>
          </>
        )}

        {phase === "write" && c.dir && (
          <>
            <p>You&apos;re building this: <b>{DIRS[c.dir].name.toLowerCase()}</b>. {DIRS[c.dir].text} The spec can only have rules for what you know about. If you leave one open, the agent decides.</p>
            {rules(c).map((r) => (
              <Choice key={r} name={`${uid}${r}`} legend={RULES[r].ask} icon={r === "rest" ? "note" : ICON[r]} hint={evidence(c, r)} value={c.spec[r] ?? null} onChange={(o) => setC({ ...c, spec: { ...c.spec, [r]: o } })} options={Object.entries(RULES[r].options).map(([id, name]) => ({ id, name }))} />
            ))}
            <div className="toy-row">
              <Button size="sm" onClick={() => go("end", build(c))}>Give it to the agent</Button>
              <Button size="sm" variant="ghost" onClick={() => go("try")}>{left > 0 ? "Try something first" : "Back to what you made"}</Button>
              {stopHere}
            </div>
          </>
        )}

        {end && (
          <div className="sickday-end" data-tone={end.good ? "teal" : "amber"}>
            <p>{TEXT[end.kind](end)}</p>
            {end.built && <Numbers end={end} />}
            {end.built && <Built c={c} end={end} />}
            <p className="sickday-cost"><b>{end.good ? "What it cost" : "What to take from it"}</b>{COST[end.kind]}{end.promised && ` ${PROMISED[c.dir === "button" && end.built ? "button" : "other"]}`}</p>
            {end.revisit.length > 0 && (
              <div className="sickday-again">
                <h5>Lessons that would help here</h5>
                <ul>{end.revisit.map((l) => <li key={l}><Link href={LESSONS[l].href}>{LESSONS[l].name}</Link>, for {LESSONS[l].for}</li>)}</ul>
              </div>
            )}
            {end.good && <p>There are other good endings, and each one gives up something different.</p>}
            <div className="toy-row">
              {end.built ? <Button size="sm" variant="secondary" onClick={() => go("write")}>Change the spec</Button> : <Button size="sm" variant="secondary" onClick={() => go(c.dir ? "try" : "listen")}>Don&apos;t stop yet</Button>}
              <Button size="sm" variant="ghost" onClick={() => { setC(START); setLast(null); go("listen"); }}>Start over</Button>
            </div>
          </div>
        )}
      </div>
    </Toy>
  );
}

/* ---------- The picture: twelve patients, and one more row for each step ---------- */

type Cell = { icon?: HoloIconName; tone?: "cyan" | "teal" | "amber" | "red" };
const FATE: Record<Fate, Cell> = { ok: { icon: "check", tone: "teal" }, again: { icon: "loop", tone: "amber" }, missed: { icon: "cross", tone: "red" } };

function Picture({ c, phase, end }: { c: Case; phase: Phase; end: End | null }) {
  const know = known(c), did = tried(c);
  const wrote = (k: Kind) => (k === "plain" ? !!c.dir : know.includes(k) && !!c.spec[k]);
  // Until the end, somebody you know nothing special about looks like everybody else in every row.
  const seen = VISITS.map(({ kind: k }): Kind => (end?.built || k === "plain" || know.includes(k) ? k : "plain"));
  const rows: { name: string; cells: Cell[] }[] = [
    { name: "Heard", cells: VISITS.map(({ kind: k }) => (k !== "plain" && know.includes(k) ? { icon: ICON[k], tone: "cyan" } : { icon: "person" })) },
  ];
  if (phase !== "listen" || c.tests.length) rows.push({ name: "Tried", cells: seen.map((k) => (did.includes(k) ? { icon: "eye", tone: "cyan" } : {})) });
  if (phase === "write" || end?.built) rows.push({ name: "Written", cells: seen.map((k) => (wrote(k) ? { icon: "note", tone: "cyan" } : {})) });
  if (end?.built) rows.push({ name: "In March", cells: end.fates.map((f) => FATE[f]) });
  const hard = know.length ? VISITS.filter((v) => v.kind !== "plain" && know.includes(v.kind)).length : 0;
  return (
    <div className="sickday-pic">
      <div aria-hidden="true">
        <p className="sickday-times">{VISITS.map((v) => <span key={v.at}>{v.at}</span>)}</p>
        {rows.map((r) => (
          <div key={r.name} className="sickday-row">
            <b>{r.name}</b>
            <ol>{r.cells.map((x, i) => <li key={i} data-tone={x.tone} data-lit={x.tone ? true : undefined}>{x.icon ? <HoloIcon name={x.icon} /> : <i />}</li>)}</ol>
          </div>
        ))}
      </div>
      <ul className="sickday-key">
        {know.map((k) => <li key={k}><HoloIcon name={ICON[k]} />{HARD[k].name}</li>)}
        <li data-plain><HoloIcon name="person" />{hard ? `The other ${VISITS.length - hard} look the same to you` : "All 12 look the same to you"}</li>
      </ul>
      <p className="sr-only" role={end ? undefined : "status"}>
        {`You know something about ${hard} of the 12 patients. ${did.length ? `You've tried it for ${seen.filter((k) => did.includes(k)).length} of them.` : ""} ${daysLeft(c)} of ${DAYS} days left.`}
      </p>
    </div>
  );
}

/* ---------- Choosing one of a few ---------- */

type Option<T> = { id: T; name: string; text?: string; note?: string; off?: boolean };
function Choice<T extends string>({ name, legend, icon, hint, value, onChange, options }: { name: string; legend: string; icon?: HoloIconName; hint?: string; value: T | null; onChange: (v: T) => void; options: Option<T>[] }) {
  return (
    <fieldset className="sickday-choice">
      <legend>{icon && <HoloIcon name={icon} />}{legend}</legend>
      {hint && <p className="sickday-dim">{hint}</p>}
      {options.map((o) => (
        <label key={o.id} data-off={o.off || undefined}>
          <input type="radio" name={name} checked={value === o.id} disabled={o.off} onChange={() => onChange(o.id)} />
          <span>{o.text ? <><b>{o.name}</b><small>{o.text}</small></> : o.name}</span>
          {o.note && <em>{o.note}</em>}
        </label>
      ))}
    </fieldset>
  );
}

/* ---------- What the tests showed ---------- */

const TRIAL: Record<"act" | "hand", Record<Dir, string>> = {
  act: {
    button: "Rita presses the button, reads where everybody went, and starts phoning them anyway. “Half of these people work on that day,” Rita says.",
    list: "Rita and a colleague work down the list together. Twice, each of them thinks that the other has phoned somebody. You add a mark that shows who's on which call, and it doesn't happen again.",
    link: "Three of the colleagues who play patients think the text is a scam, because it doesn't say which visit it's about. You change the words until all of them would trust it.",
  },
  hand: {
    button: "On the third day, a clinic has a physio off sick. You give every patient the next free time and text it to them. Five phone back, because they can't come then.",
    list: "On the third day, a clinic has a physio off sick. You make a shared sheet of who to phone first, and two people at the front desk work from it. It takes them 50 minutes. They ask if they can keep the sheet.",
    link: "On the third day, a clinic has a physio off sick. You text each patient some times to choose from. Two of them ask if it's a scam, so you add which visit it's about. Seven have chosen a time before 9:00.",
  },
};
function story(t: Test): string[] {
  if (t.way === "demo") return ["“This is great. When can we have it?” Everybody loves it, and two of them ask about the colors.", "None of them had a sick day to deal with while they looked at it, so you don't know any more than you did. Then Jordan writes: “Brightpath has told all 12 clinics that it's coming!”"];
  const knew = (k: Hard) => t.knew.includes(k);
  return [
    TRIAL[t.way][t.dir],
    `${knew("wait") ? "" : "You find out that some patients can't wait: one is five days out of a knee operation, and has to see another physio today. "}The patient who's due at 9:15 has already left home by 8:15, so an hour's warning is too short.`,
    t.way === "act"
      ? knew("silent") ? "You asked two colleagues not to pick up. Half an hour later, nobody has thought of trying them again." : "Your colleagues all pick up the phone or read the text straight away."
      : knew("silent") ? "Two patients don't answer. After 30 minutes you give their names to the front desk, who get through." : "Two patients don't answer. You hadn't thought about that, so both of them come in for nothing.",
    ...(t.way === "act" && knew("pair") ? ["One of the patients has an interpreter. Before anything moves, Rita wants to see both bookings."] : []),
  ];
}
function evidence(c: Case, r: Rule): string {
  const was = r !== "rest" && tried(c).includes(r) ? "You've tried this. " : r !== "rest" ? "You haven't tried this. " : "";
  switch (r) {
    case "soon": return was + (real(c).length ? "The 9:15 patient had left home by 8:15." : "Rita starts with the people who are about to leave home, but you don't know how early that is.");
    case "wait": return was + "The front desk knew who couldn't wait, and it wasn't always in the notes.";
    case "silent": return was + "Two patients didn't answer, nobody tried them again, and both came in for nothing.";
    case "pair": return was + "In message 47, nobody told the interpreter, and the clinic still paid $90.";
    case "rest": return "The agent can see the whole calendar, so it may find something that you didn't.";
  }
}

/* ---------- The endings ---------- */

const TITLE: Record<End["kind"], string> = {
  list: "All twelve know, and the front desk phoned every one of them",
  link: "All twelve know, and five of them chose their own time",
  sheet: "You stop, and the clinics keep the sheet",
  fair: "You stop, and you can say why",
  early: "You stop before you know what you're turning down",
  idea: "You drop the problem along with the idea",
  clumsy: "Everybody was told, and two can't come",
  untried: "The front desk was the first to try it",
  nearly: "Eleven out of twelve",
  missed: "It's no better than what they had",
  worse: "It's worse than what they had",
};
const n = (x: number, one: string, many: string) => `${x} ${x === 1 ? one : many}`;
const went = (e: End) => `A physio calls in sick at 7:30, and Rita uses what the agent built. It goes wrong for ${n(e.missed, "person", "people")}.`;
const TEXT: Record<End["kind"], (e: End) => string> = {
  list: () => "A physio calls in sick at 7:30. Rita and a colleague open the list and start with the two patients who are about to leave home. By 8:30 everybody knows, and both patients who couldn't wait have a time with the other physio.",
  link: () => "A physio calls in sick at 7:30. Five patients get a text and choose a new time while Rita phones the other seven, starting with the two who are about to leave home. By 8:30 everybody knows.",
  sheet: () => "What you did by hand was enough: a shared sheet with the right people at the top. You tidy it up and Sam, who leads Support, sends it to every clinic that asks. Lena's team works on something else.",
  fair: () => "You tell Gwen what a sick day costs a clinic, and that three out of four clinics have about four a year. Lena's team has things to fix that happen to the same clinics every day, so you do those first. If the largest customers grow, you'll look at it again.",
  early: () => "Gwen asks how bad a sick day is for a clinic, and how often it happens. You can't answer both, so you don't know if stopping was right. In March, three patients come in to Quarry Lane for nothing, as they did last time.",
  idea: () => "You learned something by trying your idea out, and then left it. But you can't tell Gwen how often a sick day comes round and what it costs a clinic, so nobody can say if it's worth fixing in a different way.",
  clumsy: () => "A physio calls in sick at 7:30, and Rita presses the button. Your rules catch all the difficult cases. But the button chose a time for everybody else, and two of those five can't come then, so Rita has to phone them and move them a second time.",
  untried: went, nearly: went, missed: went, worse: went,
};
const COST: Record<End["kind"], string> = {
  list: "Rita still has to phone all twelve, so a sick day still fills most of an hour. And three out of four clinics will use this about four times a year.",
  link: "It has the most rules to look after, and it only works because you got them right. If patients stop reading their texts, Rita won't notice at first. And three out of four clinics will use this about four times a year.",
  sheet: "Somebody has to fill in the sheet each time, and it's no help to a clinic that never hears about it. Brightpath doesn't get its button, and Jordan has to tell them.",
  fair: "Three people still come in for nothing on every sick day at Quarry Lane. Rita helped you and gets nothing back. And at the largest clinics it happens most weeks, so they'll ask again.",
  early: "Stopping is often right, but you need a reason you can explain: what the problem costs, and how often. Two days of listening would have told you.",
  idea: "If a test goes badly, ask if the idea was wrong or the problem isn't worth solving. Here you only know about the idea.",
  clumsy: "Good rules can't fix the wrong idea. Patients would rather choose a time than be given one, and three of them were ready to tell you.",
  untried: "A demo isn't a trial, and neither is a good spec. If Rita had used a rough version for an hour, the first thing to go wrong would have been easy to fix.",
  nearly: "You were close. Look at the one that went wrong, and work out if you didn't know about it or didn't write it down.",
  missed: "Before you started, three people came in for nothing. Look at each thing that went wrong, and work out if you didn't know about it, didn't write it down, or wrote a rule that you hadn't tried.",
  worse: "The agent did everything it was asked. But the spec left out most of what makes a sick day hard. Look down the columns in the picture: where a row is empty, the agent had to guess.",
};
const PROMISED = {
  button: "Brightpath saw a demo that worked perfectly, so Jordan now has some explaining to do.",
  other: "Brightpath is also waiting for the button you showed them in the demo, so somebody has to tell them it isn't coming.",
};

const Numbers = ({ end }: { end: End }) => (
  <div className="sickday-nums">
    {([["Minutes on the phone", BEFORE.minutes, end.minutes], ["People it went wrong for", BEFORE.missed, end.missed]] as const).map(([name, a, b]) => (
      <div key={name}>
        <p>{name}</p>
        {([["Before", a], ["Now", b]] as const).map(([when, x]) => (
          <p key={when}><span>{when}</span><i aria-hidden="true"><i style={{ width: `${(x / Math.max(a, b)) * 100}%` }} data-now={when === "Now" ? (b < a ? "better" : "worse") : undefined} /></i><b>{x}</b></p>
        ))}
      </div>
    ))}
  </div>
);

/** What the agent does about something the spec doesn't mention. */
const GUESS: Record<Hard, string> = {
  soon: "gave nobody a head start",
  wait: "treated them like everybody else",
  silent: "counted them as told",
  pair: "moved the visit and left the interpreter's booking alone",
};
const WENT: Record<Hard, [string, (n: number) => string]> = {
  soon: ["Both hear about it before they leave home.", (x) => (x === 1 ? "The 9:15 patient had already left, and came in for nothing." : "Both had already left, and came in for nothing.")],
  wait: ["Both see the other physio that day.", (x) => (x === 1 ? "One of the two waits nine days for a visit they needed today. It wasn't in the notes." : "Both wait nine days for a visit they needed today.")],
  silent: ["Rita tries both again and gets through.", (x) => (x === 1 ? "One reads the third text. The other never does, and comes in for nothing." : "Neither of them knows, and both come in for nothing.")],
  pair: ["Rita sees both bookings, and moves them together.", () => "The interpreter comes for nobody, and the clinic pays $90."],
};
function Built({ c, end }: { c: Case; end: End }) {
  const know = known(c);
  const bad = (k: Kind) => VISITS.filter((v, i) => v.kind === k && end.fates[i] === "missed").length;
  const used = tried(c).includes("plain");
  return (
    <div className="sickday-built">
      <h5>What the agent built, and what happened</h5>
      <ul>
        {HARDS.map((k) => {
          const how = basis(c, k), x = bad(k);
          return (
            <li key={k} data-tone={x ? "red" : "teal"}>
              <HoloIcon name={x ? "cross" : "check"} />
              <p>
                <b>{HARD[k].name}</b>
                {how === "written" ? `You wrote: ${RULES[k].options[c.spec[k]!].replace(/^\w/, (l) => l.toLowerCase())}. ` : how === "asked" ? "The agent found this in the calendar, stopped and asked you. " : `${know.includes(k) ? "You left this open" : "You didn't know about this"}, so the agent ${GUESS[k]}. `}
                {k === "soon" && how === "written" && c.spec.soon === "all" ? "Rita had 12 names and no order to phone them in, and reached both of these too late." : x ? WENT[k][1](x) : WENT[k][0]}
                {k === "pair" && x > 0 && !know.includes(k) && " One of the 60 messages was about this."}
              </p>
            </li>
          );
        })}
        <li data-tone={bad("plain") ? "red" : c.dir === "button" ? "amber" : "teal"}>
          <HoloIcon name={bad("plain") ? "cross" : c.dir === "button" ? "loop" : "check"} />
          <p>
            <b>Everybody else</b>
            {c.dir === "button" ? "The button gave them a time, and two of the five couldn't come then."
              : c.dir === "list" ? (used ? "The list shows who's on which call, as you saw it had to." : "Nobody had tried the list with two people. Each thought the other had phoned two of the patients, and both came in for nothing.")
              : used ? "The text says which visit it's about, as you saw it had to." : "Nobody had tried the text on a patient. Two of the five thought it was a scam, ignored it and came in for nothing."}
          </p>
        </li>
      </ul>
    </div>
  );
}
