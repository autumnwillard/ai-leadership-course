"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { checkMarks, FRIDAY, LOOK, MISSED, MOVED, PAGE, RESULTS, send, TELL, UNDO, type Bus, type Message, type Outcome } from "./ledger-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./ledger.css";

export function LedgerToy() {
  const [marks, setMarks] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [found, setFound] = useState(false);
  const [msg, setMsg] = useState<Partial<Message>>({});
  const [out, setOut] = useState<Outcome | null>(null);
  const next = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (found) next.current?.focus(); // the button that was pressed has gone
  }, [found]);

  const marked = checkMarks(marks);
  const ready = !!(msg.look && msg.undo && msg.tell);

  function mark(name: string) {
    setMarks(marks.includes(name) ? marks.filter((m) => m !== name) : [...marks, name]);
    setChecked(false);
  }
  function choose(part: Partial<Message>) {
    setMsg({ ...msg, ...part });
    setOut(null); // that result came from the old message
  }

  const say = out
    ? { tone: out.win ? "teal" : "amber", head: out.head, text: out.why }
    : found
      ? { tone: "cyan", head: "", text: ready ? "Send it, and see who gets on which bus on Monday." : "Choose one line for each part of the message." }
      : !checked
        ? { tone: "cyan", head: "", text: marks.length ? `You've marked ${marks.length}.` : "Nobody is marked yet." }
        : marked.fine.length
          ? { tone: "amber", head: `${marked.fine[0]} is fine.`, text: `${marked.fine[0]} is on Friday's list and was moved to Bus 7.${marked.fine.length > 1 ? ` You've marked ${marked.fine.length - 1} more like that.` : ""}` }
          : { tone: "amber", head: marked.found ? "Those are wrong, but there are more." : "Mark somebody first.", text: "Look for children who should have been moved and weren't, and for anyone who was moved and shouldn't have been." };

  return (
    <Toy
      title="Find who's on the wrong bus"
      goal={
        <>
          You work in a school office. Bus 4 stops running next Monday, so all 13 of its children will ride Bus 7. Last Friday you checked the list of their names, and today your agent moved them in the school&apos;s bus system. If a child was left on Bus 4, they&apos;ll be waiting for a bus that isn&apos;t coming. <b>Can you find everyone who&apos;s on the wrong bus, and get it put right with one message?</b>
        </>
      }
      note="The school is invented and the results are simplified. A real agent may well read every page, and may do more or less than you ask."
    >
      <div className="ledger" data-won={out?.win || undefined}>
        <div className="ledger-report" data-tone="violet">
          <HoloIcon name="agent" />
          <div>
            <h4>Your agent&apos;s report</h4>
            <p>“Done! I moved all 10 children from Bus 4 to Bus 7. The system has emailed their families.”</p>
            <p className="ledger-log">
              <span>It searched the bus system for “Bus 4”.</span>
              <span>
                The system answered: showing 1 to {PAGE} of {RESULTS.length} results.
              </span>
            </p>
          </div>
        </div>

        <h4 className="ledger-step">1. Compare the two lists</h4>
        <p>Mark every child who&apos;s on the wrong bus now. A child who&apos;s on both lists lights up in both.</p>
        <div className="ledger-lists">
          <NameList title="Friday's list" sub="Everyone who rides Bus 4" names={FRIDAY} marks={marks} locked={found} onMark={mark} />
          <NameList title="The system's record" sub="Moved to Bus 7 today" names={MOVED} marks={marks} locked={found} onMark={mark} />
        </div>
        {!found && (
          <Button
            onClick={() => {
              setChecked(true);
              setFound(marked.done);
            }}
          >
            Check the ones I marked
          </Button>
        )}

        {found && (
          <div className="ledger-fix">
            <h4 className="ledger-step" ref={next} tabIndex={-1}>
              2. Send your agent back
            </h4>
            <p>That&apos;s all five. You look each of them up in the bus system:</p>
            <ul>
              <li>
                <b>{MISSED.join(", ")}:</b> still on Bus 4.
              </li>
              <li>
                <b>Nora:</b> was on Bus 2 until today. There&apos;s a note that says “{RESULTS.find((c) => c.name === "Nora")!.note}”.
              </li>
            </ul>
            <p>Now write one message that puts it right.</p>
            <div className="ledger-parts">
              <Part title="Where to look" options={LOOK} value={msg.look} onPick={(look) => choose({ look })} />
              <Part title="Today's changes" options={UNDO} value={msg.undo} onPick={(undo) => choose({ undo })} />
              <Part title="What to report" options={TELL} value={msg.tell} onPick={(tell) => choose({ tell })} />
            </div>
            {/* Not `disabled`, so the button keeps its place in the tab order and the line below says what's missing. */}
            <Button aria-disabled={!ready || undefined} onClick={() => ready && setOut(send(msg as Message))}>
              Send the message
            </Button>
          </div>
        )}

        <p role="status" className="ledger-say" data-tone={say.tone}>
          {say.head && <b>{say.head}</b>} {say.text}
        </p>
        {out && <Monday out={out} />}
      </div>
    </Toy>
  );
}

function NameList({ title, sub, names, marks, locked, onMark }: { title: string; sub: string; names: string[]; marks: string[]; locked: boolean; onMark: (n: string) => void }) {
  return (
    <section aria-label={title}>
      <h5>
        {title} <small>{sub}</small>
      </h5>
      <ul>
        {names.map((n) => (
          <li key={n}>
            <button type="button" aria-pressed={marks.includes(n)} aria-disabled={locked || undefined} onClick={() => !locked && onMark(n)}>
              {n}
            </button>
          </li>
        ))}
      </ul>
      <p>{names.length} children</p>
    </section>
  );
}

function Part<T extends string>({ title, options, value, onPick }: { title: string; options: { id: T; label: string }[]; value?: T; onPick: (id: T) => void }) {
  const name = useId();
  return (
    <fieldset>
      <legend>{title}</legend>
      {options.map((o) => (
        <label key={o.id}>
          <input type="radio" name={name} checked={value === o.id} onChange={() => onPick(o.id)} />
          <span>{o.label}</span>
        </label>
      ))}
    </fieldset>
  );
}

const BUSES: { bus: Bus; text: string }[] = [
  { bus: 4, text: "Not running" },
  { bus: 7, text: "Running" },
  { bus: 2, text: "Running" },
];

function Monday({ out }: { out: Outcome }) {
  return (
    <div className="ledger-monday">
      <div className="ledger-report" data-tone="violet">
        <HoloIcon name="agent" />
        <div>
          <h4>Your agent&apos;s new report</h4>
          <p>“{out.report}”</p>
        </div>
      </div>
      <h4 className="ledger-step">Monday morning</h4>
      <ul>
        {BUSES.map(({ bus, text }) => {
          const kids = RESULTS.filter((c) => out.on[c.name] === bus);
          return (
            <li key={bus} data-bus={bus} data-tone={bus === 4 ? "red" : "azure"}>
              <p>
                <b>Bus {bus}</b> {text}
              </p>
              <ul>
                {kids.map((c) => {
                  const bad = bus !== (c.bus === 4 ? 7 : c.bus);
                  return (
                    <li key={c.name} data-bad={bad || undefined}>
                      {bad && <span aria-hidden="true">✕ </span>}
                      {c.name}
                      {bad && <span className="sr-only"> (wrong bus)</span>}
                    </li>
                  );
                })}
                {!kids.length && <li className="is-none">Nobody is waiting</li>}
              </ul>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
