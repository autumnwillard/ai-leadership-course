"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { LABELS, NOTES, problems, won, write, type Keep, type Keeps, type LabelId, type Line, type NoteId, type Page } from "./keepers-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./keepers.css";

export function KeepersToy() {
  const name = useId();
  const [keeps, setKeeps] = useState<Keeps>({});
  const [label, setLabel] = useState<LabelId>("notes");
  const [page, setPage] = useState<Page | null>(null);
  const [changed, setChanged] = useState(false);
  const cards = useRef<HTMLUListElement>(null);

  const left = NOTES.filter((n) => !keeps[n.id]).length;
  const bad = page ? problems(page).length : 0;
  const win = !!page && won(page);

  function keep(id: NoteId, v: Keep) {
    setKeeps({ ...keeps, [id]: v });
    setChanged(true);
  }
  function goTo(id: NoteId) {
    const input = cards.current?.querySelector<HTMLInputElement>(`[data-note="${id}"] input:checked`);
    input?.focus({ preventScroll: true });
    input?.closest("li")?.scrollIntoView({ block: "center" });
  }

  const row = (l: Line) =>
    l.bad ? (
      <div className="keepers-bad">
        <p>{l.text}</p>
        <p>
          <HoloIcon name="warning" />
          <span>
            <b>Problem: </b>
            {l.bad}
          </span>
        </p>
        {page?.opened && (
          <button type="button" onClick={() => goTo(l.note!)}>
            Go to the note<span className="sr-only"> behind “{l.text}”</span>
          </button>
        )}
      </div>
    ) : (
      <p>{l.text}</p>
    );

  return (
    <Toy
      title="What do you save for next week?"
      goal={
        <>
          Here are the corrections you gave the agent over the last two weeks. For each one, save it the way you said it, save a wider version, or leave it out. Then have the agent write this week&apos;s page. <b>Can you get a page you could hang up without correcting it?</b>
        </>
      }
      note="The café and its staff are invented. A real agent won't follow every note this exactly."
    >
      <div className="keepers">
        <ul className="keepers-cards" ref={cards}>
          {NOTES.map((n) => {
            const pick = keeps[n.id];
            const opts: [Keep, string, string?][] = [["same", "Save it like this"], ["wide", "Save this instead:", n.wide], ["out", "Leave it out"]];
            return (
              <li key={n.id} data-note={n.id} data-keep={pick}>
                <fieldset>
                  <legend>
                    <small>{n.when}, you said:</small> {n.said}
                  </legend>
                  {opts.map(([v, text, wide]) => (
                    <label key={v}>
                      <input type="radio" name={`${name}-${n.id}`} checked={pick === v} onChange={() => keep(n.id, v)} />
                      <span>
                        {text} {wide && <b>{wide}</b>}
                      </span>
                    </label>
                  ))}
                </fieldset>
              </li>
            );
          })}
        </ul>

        <div className="keepers-out">
          <fieldset className="keepers-label">
            <legend>Which description do you put at the top?</legend>
            <p>The agent sees only this line until it opens your notes.</p>
            {LABELS.map((l) => (
              <label key={l.id}>
                <input type="radio" name={`${name}-label`} checked={label === l.id} onChange={() => { setLabel(l.id); setChanged(true); }} />
                <span>{l.text}</span>
              </label>
            ))}
          </fieldset>
          <p className="keepers-ask">
            <b>You: </b>Write this week&apos;s staff page.
          </p>
          <Button size="sm" disabled={left > 0} onClick={() => { setPage(write(keeps, label)); setChanged(false); }}>
            {page ? "Ask again" : "Ask the agent"}
          </Button>
          <p role="status" className="keepers-say">
            {left > 0
              ? `${left} ${left === 1 ? "note" : "notes"} left to decide.`
              : !page
                ? "All six are decided. Ask for the page."
                : changed
                  ? "You've changed something. Ask again to see a new page."
                  : !page.opened
                    ? "The agent never opened your notes. Nothing in the description told it they were for the staff page, so it made the old mistakes again."
                    : win
                      ? "Nothing to correct. You can hang this one up."
                      : `The agent followed your notes, and ${bad === 1 ? "one thing" : `${bad} things`} went wrong. Each one is marked on the page.`}
          </p>
          <article className="keepers-page" data-state={!page ? "empty" : win ? "win" : "bad"} data-old={(page && changed) || undefined} aria-labelledby={`${name}-page`}>
            <h4 id={`${name}-page`}>This week at the café</h4>
            {!page && <p className="keepers-none">The agent hasn&apos;t written it yet.</p>}
            {page?.top && row(page.top)}
            {page?.sections.map((s) => (
              <section key={s.title}>
                <h5>{s.title}</h5>
                {s.lines.map((l) => <div key={l.text}>{row(l)}</div>)}
              </section>
            ))}
          </article>
        </div>
      </div>
      {win && !changed && (
        <p className="toy-win">
          <b>These notes will still work next week.</b> You left out the two that were about Ben&apos;s vacation and a broken oven. You widened the two that named one delivery and one cake. The headings and the phone numbers were already right for any week, and a vaguer version would have lost what you meant.
        </p>
      )}
    </Toy>
  );
}
