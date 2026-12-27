"use client";

import { useId, useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { PARTS, result, SITUATIONS, solved, type PartId, type Picks, type Went } from "./picker-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./picker.css";

const ICON: Record<PartId, HoloIconName> = { prompt: "speech", claude: "note", skill: "book", hook: "lock", mcp: "plug", subagent: "agent" };
const WENT: Record<Went, { mark: string; word: string }> = {
  ok: { mark: "✓", word: "Fine" },
  bad: { mark: "✗", word: "Wrong" },
  waste: { mark: "~", word: "Waste" },
  none: { mark: "·", word: "–" },
};

export function PickerToy() {
  const name = useId();
  const [at, setAt] = useState(0);
  const [picks, setPicks] = useState<Picks>({});
  const s = SITUATIONS[at];
  const pick = picks[s.id];
  const r = pick && result(s, pick);
  const done = solved(picks);
  const all = done === SITUATIONS.length;
  // The next one still to solve, going round.
  const next = SITUATIONS.map((_, i) => (at + 1 + i) % SITUATIONS.length).find((i) => i !== at && picks[SITUATIONS[i].id] !== SITUATIONS[i].best);

  return (
    <Toy
      title="Which one would you use?"
      goal={
        <>
          Here are six things you want from an agent. For each one, choose what to use and see how the next five moments go. <b>Find the choice that never goes wrong and never wastes anything.</b> Try some bad ideas too, because the result tells you why they don’t work.
        </>
      }
      note="The results are made up to show the pattern. A real agent won't do exactly the same thing every time."
    >
      <div className="pick-tabs" role="group" aria-label="Situations">
        {SITUATIONS.map((x, i) => {
          const ok = picks[x.id] === x.best;
          return (
            <button key={x.id} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
              <i aria-hidden>{ok ? <Check /> : i + 1}</i>
              {x.tab}
              {ok && <span className="sr-only"> (solved)</span>}
            </button>
          );
        })}
      </div>
      <p className="pick-ask">{s.text}</p>
      <fieldset className="pick-parts">
        <legend className="toy-seg-l">What would you use?</legend>
        {PARTS.map((p) => (
          <label key={p.id}>
            <input type="radio" name={name} checked={pick === p.id} onChange={() => setPicks({ ...picks, [s.id]: p.id })} />
            <HoloIcon name={ICON[p.id]} />
            <span>
              <b>{p.name}</b>
              <small>{p.blurb}</small>
            </span>
          </label>
        ))}
      </fieldset>
      <h4 className="pick-h">What happens next</h4>
      <ol className="pick-strip" key={`${s.id}-${pick}`}>
        {s.then.map((label, i) => {
          const w = r?.went[i];
          return (
            <li key={label + i} data-went={w} style={{ animationDelay: `${i * 90}ms` }}>
              <small>{label}</small>
              <i aria-hidden>{w ? WENT[w].mark : ""}</i>
              <b>{w === "none" ? <><span aria-hidden>–</span><span className="sr-only">Not affected</span></> : w ? WENT[w].word : <span className="sr-only">Not run yet</span>}</b>
            </li>
          );
        })}
      </ol>
      <p className="toy-say pick-say" role="status">
        {r ? <>{r.fits && <b className="pick-fit">Good fit. </b>}{r.text}</> : "Choose one to find out."}
      </p>
      <div className="toy-row">
        {next !== undefined && (
          <Button size="sm" variant={r?.fits ? "primary" : "secondary"} onClick={() => setAt(next)}>
            Next situation
          </Button>
        )}
        <span className="text-dim">{done} of {SITUATIONS.length} solved</span>
      </div>
      {all && <p className="toy-win">All six. Each one turned out to be the best choice once, because each fixes a different problem.</p>}
    </Toy>
  );
}
