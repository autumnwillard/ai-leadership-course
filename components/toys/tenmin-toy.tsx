"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { BUDGET, canRead, HARMFUL, ITEMS, itemOf, minutesLeft, result, type ItemId } from "./tenmin-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./tenmin.css";

const ICON: Record<ItemId, HoloIconName> = { booklet: "book", payments: "money", badges: "person", email: "send", poster: "note", booking: "door", bus: "clock", seats: "people" };
const mins = (n: number) => `${n} minute${n === 1 ? "" : "s"}`;

export function TenMinToy() {
  const [read, setRead] = useState<ItemId[]>([]);
  const [held, setHeld] = useState<ItemId[]>([]);
  const [done, setDone] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  const names = useRef<Partial<Record<ItemId, HTMLHeadingElement | null>>>({});

  const left = minutesLeft(read);
  const { out, win } = result(read, held);
  const stuck = !ITEMS.some((i) => canRead(read, i.id));
  const spent = read.flatMap((id) => Array.from({ length: itemOf(id).minutes }, () => id));

  function open(id: ItemId) {
    setRead([...read, id]);
    names.current[id]?.focus({ preventScroll: true }); // the Read button is about to go
  }
  function finish(to: boolean) {
    setDone(to);
    if (!to) {
      setRead([]);
      setHeld([]);
    }
    head.current?.focus();
  }

  return (
    <Toy
      title="Ten minutes before it goes out"
      goal={
        <>
          Reading something uses up the minutes shown beside it. Hold back anything that would cause trouble, and the rest goes out at 9:00. <b>Can you stop every serious mistake, without holding back anything that&apos;s fine?</b>
        </>
      }
      note="The school and the trip are made up."
    >
      <div className="tenmin-said">
        <HoloIcon name="agent" />
        <p>
          <b>The agent&apos;s summary:</b> “The trip is now on Friday everywhere. Nobody will be charged again. I didn&apos;t change anything else. The date check passed on all eight.”
        </p>
      </div>
      <div className={`tenmin-clock ${done ? "is-done" : ""}`}>
        <h4 ref={head} tabIndex={-1}>
          {done ? "What happened after 9:00" : `It's ${left ? `8:${60 - left}` : "9:00"}`}
        </h4>
        <div className="tenmin-bar" aria-hidden="true">
          {Array.from({ length: BUDGET }, (_, i) => (
            <i key={i} className={spent[i] ? "is-spent" : ""}>
              {spent[i] && spent[i] !== spent[i - 1] && <HoloIcon name={ICON[spent[i]]} />}
            </i>
          ))}
        </div>
        <p role="status">
          {done ? (
            <>
              <b className={win ? "is-good" : "is-bad"}>
                {win ? "You stopped all three serious mistakes." : out.length ? `${out.length} of the 3 serious mistakes went out.` : "You stopped all three serious mistakes, but you also held back something that was fine."}
              </b>{" "}
              {win && left > 0 && `You had ${mins(left)} to spare.`}
              {out.length > 0 && read.includes("booklet") && "The booklet took six of your ten minutes, and nothing in it mattered much."}
            </>
          ) : stuck ? (
            <>{left ? `${mins(left)} left, which isn't enough to read anything else.` : "No time left to read."} Hold back what you need to, then send the rest.</>
          ) : (
            `${mins(left)} left to read.`
          )}
        </p>
      </div>
      <ul className="tenmin-items">
        {ITEMS.map((it) => {
          const seen = read.includes(it.id);
          const stop = held.includes(it.id);
          const harmful = HARMFUL.includes(it.id);
          const tone = done ? (stop === harmful ? (harmful ? "teal" : undefined) : harmful ? "red" : "amber") : stop ? "amber" : undefined;
          return (
            <li key={it.id} data-tone={tone} data-seen={seen || undefined}>
              <HoloIcon name={ICON[it.id]} />
              <div className="tenmin-name">
                <h5 ref={(el) => void (names.current[it.id] = el)} tabIndex={-1}>
                  {it.name}
                </h5>
                <p>{it.goes}</p>
              </div>
              <p className="tenmin-min">
                <span aria-hidden="true">
                  {Array.from({ length: it.minutes }, (_, i) => (
                    <i key={i} />
                  ))}
                </span>
                {it.minutes} min
              </p>
              {!done && (
                <div className="tenmin-act">
                  {seen ? (
                    <button type="button" aria-pressed={stop} onClick={() => setHeld(stop ? held.filter((x) => x !== it.id) : [...held, it.id])}>
                      {stop ? "Held back" : "Hold back"}
                      <span className="sr-only"> {it.name}</span>
                    </button>
                  ) : (
                    <button type="button" disabled={!canRead(read, it.id)} onClick={() => open(it.id)}>
                      {canRead(read, it.id) ? "Read" : "No time"}
                      <span className="sr-only"> {it.name}</span>
                    </button>
                  )}
                </div>
              )}
              {seen && !done && (
                <div className="tenmin-diff">
                  <dl>
                    {it.changes.map((c) => (
                      <div key={c.now}>
                        <dt>Before</dt>
                        <dd>{c.was}</dd>
                        <dt>Now</dt>
                        <dd className="is-now">{c.now}</dd>
                      </div>
                    ))}
                  </dl>
                  {it.more && <p>{it.more}</p>}
                </div>
              )}
              {done && (
                <p className="tenmin-end">
                  <b>{stop ? "Held back." : seen ? "You read it and sent it." : "Sent without reading."}</b> {stop ? (it.saved ?? "Nothing was wrong with it, so it went out late for no reason.") : it.sent}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      {done && win && (
        <p className="toy-win">
          The summary said nobody would be charged again, but the payments file was set to charge every family. The date check passed on all eight because it only looks for the right day. It can&apos;t see a second charge, a missing ticket or a lunch nobody ordered.
        </p>
      )}
      <div className="toy-row">
        <Button size="sm" variant={done && win ? "ghost" : "primary"} onClick={() => finish(!done)}>
          {done ? "Try again" : held.length ? `Hold back ${held.length} and send the rest` : "Send everything"}
        </Button>
      </div>
    </Toy>
  );
}
