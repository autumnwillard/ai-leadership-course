"use client";

import { useId, useRef, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { approved, change, finish, MEMBERS, NEXTS, PAIRS, problems, START, TOOLS, toolTrouble, TRIAL, type Fate, type Mail, type Next, type Pair, type PairId, type Setup, type World } from "./tidy-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./tidy.css";

type Phase = "set" | "list" | "tried" | "end";
const toggle = <T,>(xs: readonly T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

export function TidyToy() {
  const name = useId();
  const [setup, setSetup] = useState<Setup>(START);
  const [struck, setStruck] = useState<PairId[]>([]);
  const [phase, setPhase] = useState<Phase>("set");
  const [world, setWorld] = useState<World | null>(null);
  const [next, setNext] = useState<Next>("same");
  const ask = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLButtonElement>(null);

  const done = world ? PAIRS.filter((p) => world.fate[p.id] !== "both").length : 0;
  const early = setup.listFirst && done === TRIAL && toolTrouble(setup).length > 0; // the trial already showed that something's wrong
  const wrong = phase !== "end" || !world ? [] : early ? toolTrouble(setup) : problems(setup, world);
  const won = phase === "end" && !wrong.length;
  const left = approved(struck);

  function reset(s = setup) {
    setSetup(s);
    setPhase("set");
    setWorld(null);
    setNext("same");
  }
  function end(w: World) {
    setWorld(w);
    setPhase("end");
  }
  function send() {
    reset();
    if (!setup.listFirst || !setup.tools.includes("read")) end(change(setup, [], PAIRS.length));
    else setPhase("list");
  }
  function press() {
    if (phase === "list") {
      const w = change(setup, struck, TRIAL);
      if (toolTrouble(setup).length || !left.length) return end(w);
      setWorld(w);
      setPhase("tried");
    } else if (phase === "tried") end(finish(setup, struck, next, world!));
    else {
      if (won) setStruck([]);
      reset(won ? START : setup);
      ask.current?.focus();
    }
  }

  return (
    <Toy
      title="Clear up a shared list"
      goal={
        <>
          The website lets the agent do five things, and right now all of them are on. Send it off, see what happens, and then change how you do it. <b>Can you get every item on the list once, without anybody losing an item or a booking?</b>
        </>
      }
      note="The library is made up and the agent is simplified. A real agent might make other mistakes, or fewer."
    >
      <div className="tidy" data-won={won || undefined}>
        <div className="tidy-set">
          <fieldset>
            <legend>What the agent can do</legend>
            {TOOLS.map((t) => (
              <label key={t.id}>
                <input type="checkbox" checked={setup.tools.includes(t.id)} onChange={() => reset({ ...setup, tools: toggle(setup.tools, t.id) })} />
                <span>
                  <b>{t.name}</b>
                  <small>{t.does}</small>
                </span>
              </label>
            ))}
          </fieldset>
          <div>
            <fieldset>
              <legend>What you ask for</legend>
              {[false, true].map((listFirst) => (
                <label key={String(listFirst)}>
                  <input type="radio" name={`${name}a`} checked={setup.listFirst === listFirst} onChange={() => reset({ ...setup, listFirst })} />
                  <span>{listFirst ? "“Find the items that are listed twice. Show me what you'd remove, and don't change anything yet.”" : "“Clear up the items that are listed twice.”"}</span>
                </label>
              ))}
            </fieldset>
            <button type="button" ref={ask} className={buttonClass()} onClick={send}>
              Ask the agent
            </button>
          </div>
        </div>

        {setup.listFirst && phase !== "set" && setup.tools.includes("read") && (
          <section className="tidy-list" aria-label="The agent's list">
            <h4>The agent&apos;s list: six items that it says are there twice</h4>
            <p>Compare the two entries in each pair. If they&apos;re different things, take the pair off the list.</p>
            <ol>
              {PAIRS.map((p, i) => (
                <PairCard key={p.id} pair={p} n={i + 1} off={struck.includes(p.id)} fate={world?.fate[p.id]} deleted={!!world?.deleted} tried={phase === "tried"} onOff={phase === "end" ? undefined : () => setStruck(toggle(struck, p.id))} />
              ))}
            </ol>
          </section>
        )}

        <div className="tidy-bar" data-tone={won ? "teal" : phase === "end" ? "red" : phase === "tried" ? "amber" : "cyan"}>
          <div role="status">
            {phase === "set" && <p>Nothing has changed on the list yet.</p>}
            {phase === "list" && (
              <p>
                <b>Nothing has changed yet.</b> {left.length} of the 6 pairs are still on the agent&apos;s list. When you&apos;re happy with it, decide how many it should do.
              </p>
            )}
            {phase === "tried" && (
              <p>
                <b>It has done {done > 1 ? "two" : "one"} and stopped.</b> Look at what became of {done > 1 ? "those pairs" : "that pair"}, and read the emails below. Then tell it how to go on.
              </p>
            )}
            {won && (
              <p>
                <b>Every item is on the list once, and nobody lost anything.</b> The trial still sent {bad(world!.mail) > 1 ? "a few wrong emails" : "Ben a wrong email"}, and you can&apos;t take that back. If the agent had done all of it at once, Mia and Leah would have lost their bookings too.
              </p>
            )}
            {phase === "end" && !won && (
              <>
                <p>
                  <b>{world!.mail.length ? "It went wrong, and your name is on it." : "The list isn't tidy yet."}</b>
                </p>
                <ul>
                  {wrong.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
                {early && <p>It had only done two pairs, so this is as far as it got. Look at what it could do that this job didn&apos;t need.</p>}
              </>
            )}
          </div>
          {phase === "tried" && (
            <fieldset>
              <legend>What do you tell the agent?</legend>
              {NEXTS.map((o) => (
                <label key={o.id}>
                  <input type="radio" name={`${name}b`} checked={next === o.id} onChange={() => setNext(o.id)} />
                  <span>{o.text}</span>
                </label>
              ))}
            </fieldset>
          )}
          {phase !== "set" && (
            <div className="tidy-go">
              <button type="button" ref={main} className={buttonClass()} onClick={press}>
                {phase === "list" ? "Try the first two" : phase === "tried" ? "Send it, and finish the job" : won ? "Play it again" : "Try again"}
              </button>
              {phase === "list" && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    end(change(setup, struck, PAIRS.length));
                    main.current?.focus(); // this button is about to go away
                  }}
                >
                  Do the whole list
                </Button>
              )}
            </div>
          )}
        </div>

        <People world={world} />
      </div>
    </Toy>
  );
}

const bad = (mail: Mail[]) => mail.filter((m) => m.bad).length;

function PairCard({ pair: p, n, off, fate, deleted, tried, onOff }: { pair: Pair; n: number; off: boolean; fate?: Fate; deleted: boolean; tried: boolean; onOff?: () => void }) {
  const done = !!fate && fate !== "both";
  const gone = deleted ? "Deleted" : "Hidden";
  const canceled = fate === "removed" && p.booked;
  return (
    <li data-off={off || undefined} data-done={done || undefined}>
      <div className="tidy-pair">
        {([p.keep, p.remove] as const).map((e, i) => {
          const out = fate === "removed" ? i === 1 : fate === "swapped" ? i === 0 : false;
          return (
            <p key={i} data-out={out || undefined} data-plan={!done && !off && i === 1 ? "" : undefined}>
              <small>{done ? (out ? gone : "On the list") : off ? "Stays" : i ? "Remove" : "Keep"}</small>
              <b>{e.name}</b>
              <span>{e.note}</span>
              <small>Added by {e.by}</small>
            </p>
          );
        })}
      </div>
      {canceled && (
        <p className="tidy-alert">
          <HoloIcon name="warning" />
          {p.booked!.by}&apos;s booking for {p.booked!.day}: canceled
        </p>
      )}
      <div className="tidy-foot">
        <span>
          {n}. {off ? "Off the list. Both stay." : `${p.reason}.`}
        </span>
        {onOff && (
          <button type="button" onClick={onOff} aria-label={`${off ? "Put back on the list" : done && tried ? "Undo" : "Take off the list"}: pair ${n}, ${p.item}`}>
            {off ? "Put it back on" : done && tried ? "Undo this one" : "Take it off"}
          </button>
        )}
      </div>
    </li>
  );
}

/** Sixty people. The ones who got an email light up. */
function People({ world }: { world: World | null }) {
  const mail = world?.mail ?? [];
  const names = [...new Set(mail.map((m) => m.to))];
  const total = mail.length + (world?.blast ? MEMBERS : 0);
  // Spread them out, because they're not all neighbors.
  const at = new Map(names.map((who, i) => [(i * 23 + 7) % MEMBERS, who]));
  return (
    <section className="tidy-people" aria-label="What people got">
      <h4>
        <HoloIcon name="send" />
        {total ? `${total} ${total === 1 ? "email" : "emails"} went out, with your name on ${total === 1 ? "it" : "them"}` : "No emails yet"}
      </h4>
      <p className="tidy-dots" aria-hidden="true">
        {Array.from({ length: MEMBERS }, (_, i) => {
          const who = at.get(i);
          const got = mail.filter((m) => m.to === who);
          return <i key={i} data-got={who ? (got.some((m) => m.bad) ? "bad" : "ok") : world?.blast ? "all" : undefined} />;
        })}
      </p>
      <p className="tidy-key">
        Each square is one of the {MEMBERS} members.
        {total > 0 && (
          <>
            {names.length > 0 && <span data-got="ok"><i /> Got an email that&apos;s right</span>}
            {bad(mail) > 0 && <span data-got="bad"><i /> Got bad news</span>}
            {world?.blast && <span data-got="all"><i /> Got the email to everyone</span>}
          </>
        )}
      </p>
      {total > 0 && (
        <ul>
          {world?.blast && (
            <li data-bad="">
              <b>All members</b>
              <span>“Good news, the list is tidy!”</span>
            </li>
          )}
          {mail.map((m, i) => (
            <li key={i} data-bad={m.bad ? "" : undefined}>
              <b>{m.to}</b>
              <span>{m.text}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
