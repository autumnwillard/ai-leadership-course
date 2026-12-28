"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { FILE, fileSize, JOBS, right, ROOM, run, sizeOf, START, verdict, won, type Entry, type Fate, type Fates, type LineId, type Work } from "./prune-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./prune.css";

const lines = (n: number) => `${n} ${n === 1 ? "line" : "lines"}`;

export function PruneToy() {
  const id = useId();
  const [fates, setFates] = useState<Fates>(START);
  const [open, setOpen] = useState<LineId | null>(null);
  const [done, setDone] = useState<{ works: Work[]; say: string } | null>(null);
  const [stale, setStale] = useState(false);
  const size = fileSize(fates);
  const win = !!done && !stale && won(done.works);
  // Each explanation is given in full once, at the first job it spoils.
  const said = done?.works.flatMap((w) => w.bits.map((b) => ({ job: w.job, bad: b.bad }))) ?? [];
  const moved = FILE.filter((l) => fates[l.id] === "skill");

  function choose(line: LineId, fate: Fate) {
    setFates({ ...fates, [line]: fate });
    setStale(true);
  }
  function go() {
    const works = run(fates);
    setDone({ works, say: verdict(fates, works) });
    setStale(false);
    setOpen(null);
  }

  return (
    <Toy
      title="Clear out the theater's file"
      goal={
        <>
          Choose a line to decide what happens to it, then give the agent its three jobs. <b>Can you get all three right?</b>
        </>
      }
      note={`The theater is made up, and the results are simplified. This agent loses track after ${ROOM} lines so that you can see the effect. A real one manages far more.`}
    >
      <div className="prune" data-won={win || undefined}>
        <div className="prune-file">
          <p className="prune-hd" data-tone={size > ROOM ? "amber" : "teal"}>
            <span>
              <HoloIcon name="note" />
              <b>CLAUDE.md</b>
            </span>
            <span>
              <b className="prune-n">{lines(size)}</b> <small>This agent can keep track of {ROOM}</small>
            </span>
          </p>
          <ul>
            {FILE.map((l) => (
              <Line key={l.id} line={l} fate={fates[l.id]} open={open === l.id} group={`${id}-${l.id}`} onOpen={() => setOpen(open === l.id ? null : l.id)} onChoose={(f) => choose(l.id, f)} />
            ))}
          </ul>
        </div>
        <div className="prune-skill" data-full={moved.length > 0 || undefined}>
          <HoloIcon name="book" />
          <p>
            <b>Skill for making programs</b>
            <span>{moved.length ? `Has ${lines(moved.reduce((n, l) => n + l.size, 0))}. The agent reads them only when it makes a program.` : "Empty so far. The agent opens it only when it makes a program."}</span>
          </p>
        </div>

        <div className="prune-go">
          <Button onClick={go}>Give the agent its jobs</Button>
        </div>
        <p className="prune-say" role="status" data-tone={!done || stale ? undefined : win ? "teal" : "amber"}>
          {!done ? (
            "Try it with the file as it is first, to see what goes wrong."
          ) : stale ? (
            "You've changed the file. The results below are from before, so give the agent its jobs again."
          ) : (
            <>
              <b>{done.works.filter(right).length} of 3 jobs came out right.</b> {done.say}
            </>
          )}
        </p>

        <ol className="prune-jobs">
          {JOBS.map((j) => {
            const w = done?.works.find((x) => x.job === j.id);
            const ok = w && right(w);
            return (
              <li key={j.id} data-tone={!w || stale ? undefined : ok ? "teal" : "red"}>
                <h4>{j.title}</h4>
                <p className="prune-ask">“{j.ask}”</p>
                {w && (
                  <div className="prune-work">
                    <p className="prune-verdict">
                      <HoloIcon name={ok ? "check" : "cross"} />
                      <b>{ok ? "Came out right" : "Went wrong"}</b>
                    </p>
                    <ul>
                      {w.bits.map((b) => (
                        <li key={b.text} data-bad={b.bad ? "" : undefined}>
                          {b.text}
                          {b.bad && <em>{said.find((s) => s.bad === b.bad)?.job === j.id ? b.bad : "The same problem again."}</em>}
                        </li>
                      ))}
                    </ul>
                    {w.skill && <p className="prune-read">It also read the skill.</p>}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </Toy>
  );
}

function Line({ line, fate, open, group, onOpen, onChoose }: { line: Entry; fate: Fate; open: boolean; group: string; onOpen: () => void; onChoose: (f: Fate) => void }) {
  const changed = typeof fate === "number";
  const size = sizeOf(line, fate);
  const choices: { fate: Fate; text: string }[] = [
    { fate: "keep", text: "Keep it as it is" },
    { fate: "delete", text: "Delete it" },
    { fate: "skill", text: "Move it to the skill for making programs" },
    ...line.rewordings.map((r, i) => ({ fate: i, text: `Change it to: “${r.text}”` })),
  ];
  return (
    <li data-fate={changed ? "changed" : fate} data-open={open || undefined}>
      <button type="button" aria-expanded={open} aria-controls={group} onClick={onOpen}>
        <span className="prune-bars" aria-hidden="true">
          {Array.from({ length: size }, (_, i) => (
            <i key={i} />
          ))}
        </span>
        <span className="prune-text">
          {fate === "keep" ? line.text : <del>{line.text}</del>} {changed && <ins>{line.rewordings[fate].text}</ins>}
          {line.size > 1 && size > 0 && <small> ({lines(size)})</small>}
          {fate !== "keep" && <b className="prune-tag">{changed ? "Changed" : fate === "delete" ? "Deleted" : "Moved to the skill"}</b>}
        </span>
        <span className="prune-more" aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      <fieldset id={group} hidden={!open}>
        <legend className="sr-only">What happens to this line?</legend>
        {choices.map((c) => (
          <label key={c.fate}>
            <input type="radio" name={group} checked={fate === c.fate} onChange={() => onChoose(c.fate)} />
            <span>{c.text}</span>
          </label>
        ))}
      </fieldset>
    </li>
  );
}
