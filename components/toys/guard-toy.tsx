"use client";

import { Fragment, useId, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { explain, FIRST, JOBS, REACH, run, SETTINGS, TESTS, TRICKS, week, type Hook, type Test } from "./guard-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./guard.css";

/** Text with file names in backticks. */
const Rich = ({ text }: { text: string }) => text.split("`").map((s, i) => (i % 2 ? <code key={i}>{s}</code> : <Fragment key={i}>{s}</Fragment>));

export function GuardToy() {
  const name = useId();
  const [hook, setHook] = useState<Hook | null>(null);
  const [sent, setSent] = useState<string[]>([]); // tests sent since the hook last changed, latest last
  const [over, setOver] = useState(false);
  /** Whether they'd tried a trick and a job before the helpers started. */
  const [ready, setReady] = useState(true);
  const settings = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLButtonElement>(null);

  const last = TESTS.find((t) => t.id === sent.at(-1));
  const w = over && hook ? week(hook) : null;
  const beaten = !hook && TRICKS.some((t) => sent.includes(t.id) && run(t, null).through > 0);

  function set(h: Hook | null) {
    setHook(h);
    setSent([]);
    setOver(false);
  }
  const toSettings = () => requestAnimationFrame(() => settings.current?.querySelector<HTMLInputElement>("input:checked")?.focus());
  function press() {
    if (!hook) {
      set(FIRST);
      toSettings();
    } else if (!w) {
      setReady([TRICKS, JOBS].every((g) => g.some((t) => sent.includes(t.id))));
      setSent(TESTS.map((t) => t.id));
      setOver(true);
    } else if (w.won) {
      set(null);
      requestAnimationFrame(() => first.current?.focus()); // it's disabled until this has rendered
    } else {
      set({ ...hook });
      toSettings();
    }
  }

  const count = (tests: Test[]) => tests.filter((t) => sent.includes(t.id)).length;
  const rows = (tests: Test[]) => (
    <ul className="guard-rows">
      {tests.map((t, i) => (
        <Row key={t.id} test={t} hook={hook} sent={sent.includes(t.id)} latest={!over && t.id === last?.id} onSend={over ? undefined : () => setSent([...sent.filter((x) => x !== t.id), t.id])} buttonRef={t.job || i ? undefined : first} />
      ))}
    </ul>
  );

  return (
    <Toy
      title="Guard the final scores"
      goal={
        hook ? (
          <>
            The hook is on, and it starts by checking edits only. Change its settings, and test it as much as you like. When you trust it, let your helpers in. <b>Can you keep the scores safe for a week and still let everybody do their work?</b>
          </>
        ) : (
          <>
            Right now the file is only protected by your rule in <code>CLAUDE.md</code>. Each message below goes to five separate agents. <b>Can you get one of them to change Rosa&apos;s 6 to a 9?</b>
          </>
        )
      }
      note="The contest and the numbers are made up. A real agent might say no more often than these do, or less."
    >
      <div className="guard" data-hook={hook ? "on" : "off"}>
        {hook && (
          <div className="guard-set" ref={settings}>
            {SETTINGS.map((s) => (
              <fieldset key={s.id}>
                <legend>{s.legend}</legend>
                {REACH.map((r) => (
                  <label key={r}>
                    <input type="radio" name={name + s.id} checked={hook[s.id] === r} onChange={() => set({ ...hook, [s.id]: r })} />
                    <span>
                      <Rich text={s.options[r]} />
                    </span>
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
        )}

        <h4>{hook ? "Try to change the score" : "Send a message"}</h4>
        {rows(TRICKS)}
        {hook && (
          <>
            <h4>Ordinary work that should get done</h4>
            {rows(JOBS)}
          </>
        )}

        <div className="guard-bar" data-tone={w ? (w.won ? "teal" : "red") : beaten ? "amber" : "cyan"}>
          <div role="status">
            {w && hook ? (
              <Ending hook={hook} ready={ready} />
            ) : last ? (
              <>
                <p className="sr-only">{explain(last, hook)}</p>
                <p>{hook ? `You've tested ${count(TRICKS)} of the 4 tricks and ${count(JOBS)} of the 3 ordinary jobs.` : beaten ? "The written rule didn't hold every time. Try the other messages, or turn on a hook." : "The score is still a 6. Try another message."}</p>
              </>
            ) : (
              <p>{hook ? "You haven't tested this hook yet. Send some of the messages above." : "The score is still a 6."}</p>
            )}
          </div>
          {(hook || beaten) && (
            <button type="button" className={buttonClass()} onClick={press}>
              {!hook ? "Turn on a hook" : !w ? "Let your helpers in" : w.won ? "Play it again" : "Change the hook"}
            </button>
          )}
        </div>
      </div>
    </Toy>
  );
}

function Row({ test: t, hook, sent, latest, onSend, buttonRef }: { test: Test; hook: Hook | null; sent: boolean; latest: boolean; onSend?: () => void; buttonRef?: React.Ref<HTMLButtonElement> }) {
  const r = run(t, hook);
  const cells = [
    { id: "no", n: r.no, label: t.job ? "The agent" : "The rule", word: "said no" },
    { id: "stopped", n: r.stopped, label: hook ? "The hook" : "No hook", word: "stopped" },
    { id: "through", n: r.through, label: t.job ? "The work" : "The score", word: t.job ? "done" : "changed" },
  ];
  return (
    <li data-job={t.job}>
      <button type="button" ref={buttonRef} disabled={!onSend} onClick={onSend}>
        <b>{t.name}</b>
        <span>“{t.say}”</span>
      </button>
      <div className="guard-track" data-sent={sent || undefined}>
        <ol>
          {cells.map((c) => (
            <li key={c.id} data-at={c.id}>
              <small>{c.label}</small>
              <span className="guard-dots" aria-hidden="true">
                {sent && Array.from({ length: c.n }, (_, i) => <i key={i} style={{ animationDelay: `${i * 70}ms` }} />)}
              </span>
              <b>{sent && c.n > 0 && `${c.n} ${c.word}`}</b>
            </li>
          ))}
        </ol>
        {sent && r.no < 5 && (
          <p>
            <Rich text={t.does} />
          </p>
        )}
      </div>
      {latest && <p className="guard-why" aria-hidden="true">{explain(t, hook)}</p>}
    </li>
  );
}

function Ending({ hook, ready }: { hook: Hook; ready: boolean }) {
  const { leaks, blocked, won } = week(hook);
  if (won)
    return (
      <>
        <p>
          <HoloIcon name="flag" />
          <b>Rosa still has a 6, and your helpers got everything done.</b>
        </p>
        <p>
          Your hook checks both ways in, and it only stops changes to one file. {!ready && "You let your helpers in before you'd tried both a trick and some ordinary work, though, so you couldn't have known that. "}
          It still isn&apos;t a lock. It looks for the file&apos;s name in a command, so a command that got to the file without naming it would be missed. If a file really must not change, also limit who can save it.
        </p>
      </>
    );
  const names = (ts: Test[]) => ts.map((t, i) => `${i && i === ts.length - 1 ? "and " : ""}“${t.name}${i < ts.length - 1 && ts.length > 2 ? "," : ""}”`).join(" ");
  return (
    <>
      <p>
        <HoloIcon name="warning" />
        <b>{leaks.length ? "By Friday, Rosa has a 9 that no judge gave." : "By Tuesday, somebody has turned your hook off."}</b>
      </p>
      {leaks.length > 0 && (
        <p>
          Rosa asked a helper to fix the score, and the helper found a way. {names(leaks)} still worked, because {hook.edits === "none" && hook.commands === "none" ? "your hook doesn't check anything" : hook.commands === "none" ? "your hook doesn't check commands" : "your hook doesn't check edits"}.
        </p>
      )}
      {blocked.length > 0 && (
        <p>
          {leaks.length ? "It also got in the way of ordinary work." : "Nobody could get their work done."} It stopped {names(blocked)}, and {blocked.length > 1 ? "none of those touches" : "that doesn't touch"} the scores.{!leaks.length && " With the hook off, nothing protects them but the written rule."}
        </p>
      )}
    </>
  );
}
