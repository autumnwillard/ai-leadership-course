"use client";

import { Fragment, memo, useMemo, useState, type CSSProperties } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import {
  ending, follow, MAX_WRONG, MINUTES, ORDERS, run, START, STEPS, WORKERS, worthOpening,
  type Ending, type Kind, type Machine, type Result, type State, type Step, type Worker,
} from "./chain-model";
import { Toy } from "./toy";
import { usePlay } from "./use-play";
import "@/components/visuals/visuals.css";
import "./chain.css";

const WORKER: Record<Worker, { name: string; icon: HoloIconName }> = {
  program: { name: "Program", icon: "code" },
  ai: { name: "AI", icon: "brain" },
  person: { name: "Ilse", icon: "person" },
};
const STEP: Record<Step, { name: string; hands: string; how: Record<Worker, string> }> = {
  read: {
    name: "Read the order",
    hands: "a list of cheeses",
    how: {
      program: "Copies the boxes of the order form. Anything else gets a “please use the form”.",
      ai: "Reads any message, however it’s written, and makes a list.",
      person: "Reads every order and types the list. Two minutes each.",
    },
  },
  add: {
    name: "Add it up",
    hands: "the list, with a total",
    how: {
      program: "Follows the price list: 10% off from $180, then $8 for the van.",
      ai: "Has the price list, and works out each total itself.",
      person: "Uses a calculator. One minute each.",
    },
  },
  spot: {
    name: "Spot the odd ones",
    hands: "only the odd ones",
    how: {
      program: "Stops anything over three times their usual, and customers who owe you.",
      ai: "Stops messages that sound like more than an order.",
      person: "Looks through every order for anything strange. One minute each.",
    },
  },
  answer: {
    name: "Answer the odd ones",
    hands: "",
    how: {
      program: "Sends the usual “Thanks for your order!”",
      ai: "Decides what to do, and writes back.",
      person: "Decides what to do, and calls if needed. Five minutes each.",
    },
  },
};
const LEFT: Record<State, string> = { right: "", wrong: "went wrong here", stuck: "couldn’t be read", late: "waiting for Ilse" };
const STATE: Record<State, string> = { right: "Came out right", wrong: "Went wrong", stuck: "Sent back", late: "Not answered" };
/** When the last order has come through. Each order spends one unit at a step, and they set off one after another. */
const END = 6.5;

function Mark({ state }: { state: State | "moving" }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" className="chain-mark" data-state={state}>
      {state === "wrong" ? <path d="M2 2L10 10M10 2L2 10" /> : state === "moving" || state === "right" ? <rect x="2" y="2" width="8" height="8" /> : <circle cx="6" cy="6" r="4" />}
    </svg>
  );
}

/** All 100 orders over the machine. 0 is the tray at the top, 1 to 4 are the steps, 5 is the van. */
const Orders = memo(function Orders({ result, t }: { result: Result; t: number }) {
  const resting = [0, 0, 0, 0, 0, 0];
  return (
    <div className="chain-orders" aria-hidden="true">
      {result.orders.map((o) => {
        const rest = o.at ? STEPS.indexOf(o.at) + 1 : 5;
        const pile = resting[rest]++;
        const now = Math.max(0, Math.floor(t - o.id * 0.013));
        const there = now >= rest;
        return (
          <i key={o.id} data-lane={there ? rest : now} style={{ "--i": there ? pile : o.id, "--s": there ? rest : now } as CSSProperties}>
            <Mark state={there ? o.state : "moving"} />
          </i>
        );
      })}
    </div>
  );
});

export function ChainToy() {
  const [machine, setMachine] = useState<Machine>(START);
  const [open, setOpen] = useState<Kind>();
  const { t, play, jump } = usePlay(END, 7000, 0);
  const result = useMemo(() => run(machine), [machine]);
  const end = ending(machine, result);
  const won = end === "numbers" || end === "words";
  const done = t >= END;
  const running = t > 0 && !done;
  const tick = done ? END : Math.floor(t * 8) / 8;
  const kinds = useMemo(() => worthOpening(result), [result]);
  const shown = open && kinds.includes(open) ? open : kinds[0];
  const trip = follow(result, shown);
  const swap = (step: Step, by: Worker) => {
    setMachine({ ...machine, [step]: by });
    jump(0);
  };

  return (
    <Toy
      title="Take the machine apart"
      goal={
        <>
          This is the supplier&apos;s machine, where AI does every step. Drop last night&apos;s 100 orders in, and see what comes out. Then change who does what.{" "}
          <b>Get all 100 answered before the van leaves, with at most {MAX_WRONG} going wrong.</b> Ilse has {MINUTES} minutes.
        </>
      }
      note="The orders, times and costs are made up, and so is how often AI slips. Here, Ilse never makes a mistake and the program has no bugs. In real life, both happen."
    >
      <div className="chain" data-moving={running || undefined}>
        <div className="chain-tray"><p><b>Last night&apos;s orders</b></p></div>
        {STEPS.map((step, i) => {
          const by = machine[step];
          const left = done ? result.orders.filter((o) => o.at === step) : [];
          return (
            <Fragment key={step}>
              <fieldset className="chain-step" data-by={by}>
                <legend className="sr-only">{STEP[step].name}: who does it?</legend>
                <div className="chain-head">
                  <HoloIcon name={WORKER[by].icon} />
                  <p aria-hidden="true"><b>{i + 1}. {STEP[step].name}</b></p>
                  <div className="seg">
                    {WORKERS.map((w) => (
                      <label key={w}>
                        <input type="radio" name={`chain-${step}`} checked={by === w} onChange={() => swap(step, w)} />
                        <span>{WORKER[w].name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <p className="chain-how">{STEP[step].how[by]}</p>
                <p className="chain-left" data-state={left[0]?.state}>{left.length > 0 && <><b>{left.length}</b> {LEFT[left[0].state]}</>}</p>
              </fieldset>
              <p className="chain-pass">{STEP[step].hands ? <>passes on <b>{STEP[step].hands}</b></> : <>out to the van</>}</p>
            </Fragment>
          );
        })}
        <div className="chain-tray is-out"><p><b>Came out right</b> {done && <span>{result.right}</span>}</p></div>
        <Orders result={result} t={tick} />
      </div>

      <div className="toy-row">
        <button type="button" className={buttonClass("primary", "sm")} onClick={running ? () => jump(END) : play}>
          {running ? "Skip to the end" : done ? "Run it again" : "Drop the orders in"}
        </button>
      </div>

      {done && (
        <div className="chain-end" data-tone={won ? "teal" : end === "wrong" ? "red" : "amber"}>
          <h4>{TITLE[end]}</h4>
          <dl>
            <div data-ok={result.wrong <= MAX_WRONG}><dt>Went wrong</dt><dd>{result.wrong}</dd></div>
            <div data-ok={!result.stuck && !result.late}><dt>Not answered</dt><dd>{result.stuck + result.late}</dd></div>
            <div data-ok="true"><dt>Ilse&apos;s time</dt><dd>{result.minutes} min</dd></div>
            <div data-ok="true"><dt>Cost of the 100</dt><dd>${result.cost.toFixed(2)}</dd></div>
          </dl>
        </div>
      )}
      <p role="status" className="toy-say">{done && verdict(end, machine, result)}</p>

      {done && (
        <div className="chain-open">
          <h4 id="chain-open">Open an order and follow it through</h4>
          <div role="radiogroup" aria-labelledby="chain-open" className="chain-slips">
            {kinds.map((k) => ({ k, ...follow(result, k) })).map(({ k, state, count }) => (
              <label key={k}>
                <input type="radio" name="chain-slip" checked={shown === k} onChange={() => setOpen(k)} />
                <Mark state={state} />
                <span>{ORDERS[k].text}<small>{STATE[state]}{count > 1 && `, and ${count - 1} like it`}</small></span>
              </label>
            ))}
          </div>
          <ol className="chain-trip">
            {trip.lines.map((l) => (
              <li key={l.step} data-by={l.by} data-bad={l.bad || undefined}>
                <HoloIcon name={l.bad ? "warning" : WORKER[l.by!].icon} />
                <p><b>{STEP[l.step].name}, {WORKER[l.by!].name}</b>{l.says}</p>
              </li>
            ))}
          </ol>
          {trip.lines.length < 4 && trip.state === "right" && <p className="toy-hint">It never got to step 4, because nothing about it was odd.</p>}
        </div>
      )}
    </Toy>
  );
}

const TITLE: Record<Ending, string> = {
  stuck: "Most customers were told to use the form",
  late: "The van left while orders were still waiting",
  wrong: "Every order got an answer, and too many were wrong",
  numbers: "A good morning: a program watches the numbers",
  words: "A good morning: AI watches the words",
};

function verdict(end: Ending, m: Machine, r: Result) {
  const sums = r.orders.filter((o) => o.at === "add").length;
  if (end === "stuck") return <>{r.stuck} of the 100 people wrote a normal message, and the program can only read the form. It was right about everything it understood.</>;
  if (end === "late") return <>Ilse ran out of time, and {r.late} orders were still waiting. Nearly all of them were ordinary. Which steps could do without a person?</>;
  if (end === "wrong")
    return sums ? (
      <>{r.wrong} went wrong, and {sums} of those are totals. They look like all the other totals, so nobody will notice until a customer does. Look at which step each cross is on.</>
    ) : (
      <>The totals are right, but {r.wrong} customers with something unusual got the wrong answer. Somebody has to decide about those, and Ilse has {MINUTES - r.minutes} minutes left.</>
    );
  if (end === "numbers")
    return <>Only {r.wrong} went wrong. The program stopped every strange amount, and couldn&apos;t see that two customers had written something that mattered. It also stopped ten big orders that were fine, so Ilse needed {r.minutes} minutes. The other good answer goes wrong in different places.</>;
  return <>Only {r.wrong} went wrong, and Ilse needed {r.minutes} minutes. AI noticed the complaint and the goodbye. But it only looked at the words, so three wrong orders with ordinary words went out. The other good answer goes wrong in different places.</>;
}
