"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { ending, EVENINGS, FIRST, finished, HAPPENED, HOMES, LEFT, nameOf, openProblems, PANELS, queueFor, saturday, send, WANT, type Happened, type Home, type Panel, type Tool, type Want } from "./rounds-model";
import { RoundsScreen } from "./rounds-screen";
import { Toy } from "./toy";
import "./rounds.css";

const START = HOMES.filter((h) => h.been).map((h) => h.last);
const SIGN = { good: "✓", slow: "~", bad: "✕" } as const;
const TONE = { good: "teal", slow: "amber", bad: "red" } as const;
const STEPS = 4;
type Stage = "try" | "tell" | "new" | "saturday";

export function RoundsToy() {
  const [tool, setTool] = useState<Tool>(FIRST);
  const [used, setUsed] = useState(0);
  const [stage, setStage] = useState<Stage>("try");
  const [reply, setReply] = useState("");
  // Trying it
  const [step, setStep] = useState(0);
  const [said, setSaid] = useState(""); // what happened at this step; the next one waits for a press
  const [ticks, setTicks] = useState(START);
  const [opened, setOpened] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [asking, setAsking] = useState<Home | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  // Telling the agent
  const [happened, setHappened] = useState<Happened | null>(null);
  const [want, setWant] = useState<Want | null>(null);
  const [cut, setCut] = useState<Panel[]>([]);
  const head = useRef<HTMLHeadingElement>(null);
  const toHead = useRef(false);

  useEffect(() => {
    if (toHead.current) head.current?.focus();
    toHead.current = false;
  }, [stage, step]);

  const version = used + 1;
  const q = queueFor(version);
  const left = EVENINGS - used;
  const tried = step >= STEPS;

  function go(to: Stage) {
    toHead.current = true;
    setStage(to);
  }
  function tryIt() {
    setStep(0);
    setSaid("");
    setTicks(START);
    setOpened([]);
    setQuery("");
    setNotes([]);
    go("try");
  }
  function note(text: string, line?: string) {
    setSaid(text);
    if (line) setNotes([...notes, line]);
  }
  function next() {
    toHead.current = true;
    setSaid("");
    setQuery("");
    if (step === 2 && !tool.ticks) setTicks([]); // the phone locks on the way to the last question
    setStep(step + 1);
  }
  function give(h: Home) {
    setAsking(null);
    const wanted = step === 0 ? q.find : step === 2 ? q.note : null;
    if (said || !wanted) return;
    if (h !== wanted) return setSaidOnly(`That's ${nameOf(h)}. ${nameOf(wanted)} is still waiting.`);
    setTicks([...ticks, h.last]);
    if (step === 0)
      return tool.find ? note(`Found. ${h.first} thanks you and goes.`, "✓ You found the first person in a couple of seconds.") : note(`${h.first} has the box. That was a lot of scrolling for one name, and there will be sixteen on Saturday.`, "~ You had to scroll past most of the list to find one name.");
    if (tool.eggs) return note(`You read “No eggs” next to the name, so you take the eggs out before you hand over the box.`, "✓ You saw the allergy before you handed over the box.");
    if (opened.includes(h.last)) return note("You pressed the little i, so you knew to take the eggs out. Would you press it for every person, in the rain?", "✕ The egg allergy is behind the little i. You only saw it because you pressed.");
    return note(`${h.first} looks in the box and says, “I can't eat eggs. I did put that on the form.” It was behind the little i next to the name.`, `✕ You nearly gave eggs to ${h.first}, who's allergic.`);
  }
  // A wrong press: say so, but stay on this step.
  const [slip, setSlip] = useState("");
  const setSaidOnly = (s: string) => setSlip(s);
  function tick(h: Home) {
    setSlip("");
    if (tool.popup) return setAsking(h);
    give(h);
  }
  function answerLeft(n: number) {
    setSlip("");
    if (n !== LEFT) return setSlip(`Jo brings out ${n}, and that's wrong. Look again.`);
    note(tool.panels.includes("left") ? "Right. It says so at the top, so that took you a second." : "Right, but you had to count the rows to work it out.", tool.panels.includes("left") ? "✓ You could tell Jo how many boxes were left." : "~ You had to count the rows to tell Jo how many boxes were left.");
  }
  function answerPartner(yes: boolean) {
    if (tool.ticks) return yes ? note(`Right. ${nameOf(q.partner)} is ticked, so the box has already gone out.`, "✓ Your phone locked, and the ticks were still there.") : setSlip(`Look again. Is there a tick next to ${nameOf(q.partner)}?`);
    note(yes ? "You're guessing. Your phone locked while it was in your pocket, and every tick has gone." : `You hand over a box, and Jo says that the ${q.partner.last} family already had theirs. Your phone locked, and every tick has gone.`, "✕ Your phone locked, and every tick was gone.");
  }

  function sendIt() {
    const r = send(tool, happened, want, cut);
    setTool(r.tool);
    setReply(r.reply);
    setUsed(used + 1);
    setHappened(null);
    setWant(null);
    setCut([]);
    go("new");
  }
  function restart() {
    setTool(FIRST);
    setUsed(0);
    setHappened(null);
    setWant(null);
    setCut([]);
    tryIt();
  }

  const message = [happened && HAPPENED[happened], want && WANT.find((w) => w.id === want)!.text, cut.length > 0 && `Please take out ${cut.map((c) => PANELS[c].toLowerCase()).join(" and ")}.`].filter(Boolean).join(" ");
  const ready = (happened && want) || (cut.length > 0 && !happened && !want);
  const end = ending(tool, used);
  const live = { ticks, opened, query, onQuery: setQuery, onTick: tick, onNote: (h: Home) => setOpened([...opened, h.last]) };
  const toSaturday = (main: boolean) => (
    <button type="button" className={buttonClass(main ? "primary" : "ghost", "sm")} onClick={() => go("saturday")}>
      Use it on Saturday
    </button>
  );

  return (
    <Toy
      title="Make it good by Saturday"
      goal={
        <>
          An agent made you the page below, and everything on it works. Try it on a short line of people, then tell the agent what to change. <b>You have four evenings before Saturday. Stop as soon as you&apos;d trust it with sixteen families.</b>
        </>
      }
      note="The families and the agent's replies are made up. It does exactly what your words say, so you can see what each message gets you."
    >
      <div className="rd">
        <ol className="rd-eves" aria-label={`${used} of ${EVENINGS} evenings used`}>
          {["Tue", "Wed", "Thu", "Fri"].map((d, i) => (
            <li key={d} data-used={i < used || undefined}>
              {d}
              <span aria-hidden="true">{i < used ? " ✓" : ""}</span>
            </li>
          ))}
          <li className="is-sat" data-now={stage === "saturday" || undefined}>
            Sat
          </li>
        </ol>

        {stage === "try" && !tried && (
          <div className="rd-two">
            <div className="rd-side">
              <p className="rd-v">
                Version {version}, person {step + 1} of {STEPS}
              </p>
              <h4 ref={head} tabIndex={-1}>
                {step === 0 && `${nameOf(q.find)} is at the front of the line`}
                {step === 1 && "Jo, who helps you, shouts from the shed"}
                {step === 2 && `${nameOf(q.note)} is next`}
                {step === 3 && `Somebody asks about ${nameOf(q.partner)}`}
              </h4>
              {!said && (
                <p>
                  {step === 0 && "Find the name on the page and press Collected."}
                  {step === 1 && "“How many boxes are still to go out?”"}
                  {step === 2 && "Mark the box as collected, and hand it over."}
                  {step === 3 && `You've had your phone in your pocket while you carried a box. Now a neighbor asks, “Has anyone picked up for ${nameOf(q.partner)} yet?” Look at the page.`}
                </p>
              )}
              {!said && step === 1 && (
                <div className="toy-row">
                  {[5, 7, 9].map((n) => (
                    <button key={n} type="button" className={buttonClass("secondary", "sm")} onClick={() => answerLeft(n)}>
                      {n} boxes
                    </button>
                  ))}
                </div>
              )}
              {!said && step === 3 && (
                <div className="toy-row">
                  <button type="button" className={buttonClass("secondary", "sm")} onClick={() => answerPartner(true)}>
                    Yes, they have it
                  </button>
                  <button type="button" className={buttonClass("secondary", "sm")} onClick={() => answerPartner(false)}>
                    No, here&apos;s the box
                  </button>
                </div>
              )}
              {asking && (
                <div className="toy-row">
                  <p>Are you sure? You pressed Collected for {nameOf(asking)}.</p>
                  <button type="button" autoFocus className={buttonClass("secondary", "sm")} onClick={() => give(asking)}>
                    Yes, I&apos;m sure
                  </button>
                </div>
              )}
              <p role="status" className="rd-said">
                {said || slip}
              </p>
              {said && (
                <button type="button" className={buttonClass("primary", "sm")} onClick={next}>
                  {step === STEPS - 1 ? "See what you noticed" : "Next person"}
                </button>
              )}
            </div>
            <RoundsScreen tool={tool} live={live} label={`Your page, version ${version}`} />
          </div>
        )}

        {stage === "try" && tried && (
          <>
            <h4 ref={head} tabIndex={-1}>
              What you noticed in version {version}
            </h4>
            <ul className="rd-noticed">
              {notes.map((n) => (
                <li key={n} data-tone={n[0] === "✓" ? "teal" : n[0] === "~" ? "amber" : "red"}>
                  <b aria-hidden="true">{n[0]}</b>
                  <span>{n.slice(2)}</span>
                </li>
              ))}
            </ul>
            <p>
              {left === 0 ? "It's Friday night, so this is the version you'll use." : `You have ${left === 1 ? "one evening" : `${left} evenings`} left. You can ask for another version, or stop here.`}
            </p>
            <div className="toy-row">
              {left > 0 && (
                <button type="button" className={buttonClass("primary", "sm")} onClick={() => go("tell")}>
                  Tell the agent what to change
                </button>
              )}
              {toSaturday(left === 0)}
            </div>
          </>
        )}

        {stage === "tell" && (
          <>
            <h4 ref={head} tabIndex={-1}>
              What do you tell the agent?
            </h4>
            <p>Choose what happened and what you need, and it goes in one message. You can send one message an evening.</p>
            <div className="rd-tell">
              <Pick name="What happened" value={happened} onPick={setHappened} options={openProblems(tool).map((h) => ({ id: h, text: HAPPENED[h] }))} />
              <Pick name="What you want" value={want} onPick={setWant} options={WANT} />
              {tool.panels.length > 0 && (
                <fieldset>
                  <legend>Take anything out? (as many as you like)</legend>
                  {tool.panels.map((p) => (
                    <label key={p}>
                      <input type="checkbox" checked={cut.includes(p)} onChange={() => setCut(cut.includes(p) ? cut.filter((x) => x !== p) : [...cut, p])} />
                      {PANELS[p]}
                    </label>
                  ))}
                </fieldset>
              )}
            </div>
            <p className="rd-msg" data-empty={!message || undefined}>
              <b>Your message:</b> {message ? `“${message}”` : "nothing yet"}
            </p>
            <div className="toy-row">
              <button type="button" className={buttonClass("primary", "sm")} disabled={!ready} onClick={sendIt}>
                Send it
              </button>
              {toSaturday(false)}
            </div>
          </>
        )}

        {stage === "new" && (
          <div className="rd-two">
            <div className="rd-side">
              <h4 ref={head} tabIndex={-1}>
                Here&apos;s version {version}
              </h4>
              <p className="rd-msg">
                <b>The agent:</b> “{reply}”
              </p>
              <p className="toy-hint">{tool.changed.length ? "What it changed has a bright outline." : "Nothing on the page has changed."} Does it do what you needed?</p>
              <div className="toy-row">
                <button type="button" className={buttonClass("primary", "sm")} onClick={tryIt}>
                  Try version {version}
                </button>
              </div>
            </div>
            <RoundsScreen tool={tool} showChanges label={`Your page, version ${version}. ${reply}`} />
          </div>
        )}

        {stage === "saturday" && (
          <>
            <div className="rd-end" data-tone={end.tone}>
              <h4 ref={head} tabIndex={-1}>
                <span aria-hidden="true">{end.won ? "✓ " : "✕ "}</span>
                {end.title}
              </h4>
              <p>{end.text}</p>
            </div>
            <ul className="rd-noticed" aria-label="Saturday morning">
              {saturday(tool).map((r) => (
                <li key={r.id} data-tone={TONE[r.grade]}>
                  <b aria-hidden="true">{SIGN[r.grade]}</b>
                  <span>{r.text}</span>
                </li>
              ))}
            </ul>
            {used > 0 && (
              <div className="rd-pair">
                <figure>
                  <figcaption>The first version</figcaption>
                  <RoundsScreen tool={FIRST} label="The first version: weather, a chart and a long list in no useful order" />
                </figure>
                <figure>
                  <figcaption>The one you used</figcaption>
                  <RoundsScreen tool={tool} label={`The version you used on Saturday, after ${used} ${used === 1 ? "change" : "changes"}`} />
                </figure>
              </div>
            )}
            <div className="toy-row">
              <button type="button" className={buttonClass(end.won && finished(tool) ? "ghost" : "primary", "sm")} onClick={restart}>
                {end.won ? "Start the week again" : "Try the week again"}
              </button>
            </div>
          </>
        )}
      </div>
    </Toy>
  );
}

function Pick<T extends string>({ name, value, options, onPick }: { name: string; value: T | null; options: { id: T; text: string }[]; onPick: (v: T) => void }) {
  return (
    <fieldset>
      <legend>{name}</legend>
      {options.map((o) => (
        <label key={o.id}>
          <input type="radio" name={name} checked={value === o.id} onChange={() => onPick(o.id)} />
          {o.text}
        </label>
      ))}
    </fieldset>
  );
}
