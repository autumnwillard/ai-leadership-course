"use client";

import { useId, useState } from "react";
import { HoloIcon } from "@/components/visuals/icons";
import { BOOKINGS, MAX, moves, result, seen, testOf, TESTS, WRONG, type Future, type TestId } from "./fork-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./fork.css";

const FUTURES: { id: Future; name: string; text: string }[] = [
  { id: "ready", name: "If the vet visits are ready", text: "People correct about one booking in 60." },
  { id: "early", name: "If they aren't", text: "People correct about one in eight, and don't mention it." },
];

export function ForkToy() {
  const [test, setTest] = useState<TestId>("time");
  const [limit, setLimit] = useState(0);
  const uid = useId();
  const { look, reads } = testOf(test);
  const out = result(test, limit);
  return (
    <Toy
      title="Find a test that could say no"
      goal={<>It&apos;s the end of February. One of these two pictures is true, and you don&apos;t know which. <b>Choose what you&apos;ll look at, so that the answer is “move” in one of them and “stay” in the other.</b></>}
      note="The bookings are made up."
    >
      <div className="fork-ctl">
        <fieldset>
          <legend>We&apos;ll look at this</legend>
          {TESTS.map((t) => (
            <label key={t.id}>
              <input type="radio" name={uid} checked={test === t.id} onChange={() => setTest(t.id)} />
              <span>{t.name}</span>
            </label>
          ))}
        </fieldset>
        <div className="fork-limit" data-off={!look || undefined}>
          <label htmlFor={`${uid}l`}>Move if people corrected no more than <b>{limit}</b></label>
          <input id={`${uid}l`} type="range" min={0} max={MAX} value={limit} disabled={!look} onChange={(e) => setLimit(Number(e.target.value))} />
          {!look && <p className="toy-hint">This only matters when you count corrections.</p>}
        </div>
      </div>
      <div className="fork-two">
        {FUTURES.map((f) => {
          const go = moves(test, f.id, limit);
          return (
            <section key={f.id} aria-label={f.name}>
              <h4>{f.name}</h4>
              <p>{f.text}</p>
              <div className="fork-grid" aria-hidden="true">
                {Array.from({ length: BOOKINGS }, (_, i) => <i key={i} data-seen={i >= BOOKINGS - look || undefined} data-bad={WRONG[f.id].includes(i) || undefined} />)}
              </div>
              <p className="fork-reads">You&apos;d see: <b>{look ? `${seen(test, f.id)} corrected out of ${look}` : reads}</b></p>
              <p className="fork-says" data-go={go || undefined}><HoloIcon name={go ? "door" : "lock"} /> {go ? "Move" : "Stay"}</p>
            </section>
          );
        })}
      </div>
      <p role="status" className={out === "tells" ? "toy-win" : "toy-say"}>
        {out === "tells" ? (
          <><b>This test can tell them apart.</b> It says “move” when the work is ready, and “stay” when it isn&apos;t. {limit > 4 ? "With a limit that high, a February just a little better than the bad one would pass too. You might want it lower." : "If you get a number in between, you stay a month longer and look at what people keep correcting."}</>
        ) : out === "strict" ? (
          <>You&apos;d stay in both. People make a mistake now and then too, so if one correction is too many, you&apos;ll never move.</>
        ) : test === "quiet" ? (
          <>You&apos;d move in both. No clinic complains, because people correct the bookings before a clinic sees them.</>
        ) : test === "five" ? (
          <>You&apos;d move in both. When one booking in eight is wrong, five in a row can easily be right.</>
        ) : look ? (
          <>You&apos;d move in both, because the limit lets the bad February through.</>
        ) : (
          <>You&apos;d move in both. It&apos;s true, and it says nothing about whether the bookings are right.</>
        )}
      </p>
    </Toy>
  );
}
