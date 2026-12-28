"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { NOTE, omar, PARTS, pieceOf, SAYS, watch, type Note, type PartId, type SayId, type Slot } from "./tester-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./tester.css";

/** The parts of the page, drawn. Nothing in here is a real control. */
const ART: Record<PartId, ReactNode> = {
  discount: <><b>10% off your next cake!</b><span className="tester-box">Your email</span></>,
  cake: (
    <span className="tester-cake">
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <path d="M8 22c0-5 11-9 24-9s24 4 24 9v16c0 4-11 7-24 7S8 42 8 38z" />
        <path d="M8 22c0 5 4 4 6 8s6 3 8 0 7 5 11 1 7 3 10-1 5 0 7-3 6-1 6-5" />
        <path d="M32 13V5M29 5c0-2 3-4 3-4s3 2 3 4-6 2-6 0" />
      </svg>
      <span><b>Lemon cake</b>$30, serves 10</span>
    </span>
  ),
  icing: <><b>Icing color</b><span className="tester-dots" aria-hidden="true"><i /><i /><i /><i /><i /></span></>,
  day: <><b>Which day?</b><span className="tester-days"><span>Fri</span><span className="is-on">Sat</span><span>Sun</span></span></>,
  pickup: <>Pick up at our <b>Dock Street</b> shop.</>,
  shops: <><b>Our shops</b><span>Main Street, open until 6</span><span>Dock Street, open until 4</span></>,
  order: <span className="tester-order">Place order</span>,
};

export function TesterToy() {
  const name = useId();
  const [phase, setPhase] = useState<"page" | "watch" | "write">("page");
  const [cut, setCut] = useState<PartId[]>([]);
  const [say, setSay] = useState<SayId | null>(null);
  const [shown, setShown] = useState(1);
  const [note, setNote] = useState<Note>({});
  const [sent, setSent] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const head = useRef<HTMLHeadingElement>(null);

  const w = say && watch(cut, say);
  const over = !!w && shown > w.steps.length;
  const useful = w?.verdict === "useful";
  const reply = sent ? omar(note) : null;
  const ready = !!(note.who && note.did && note.open);

  // Focus follows the phase, because the button that changed it is gone.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else (phase === "watch" ? main : head).current?.focus();
  }, [phase]);
  useEffect(() => {
    if (phase === "watch") root.current?.querySelector("[data-now]")?.scrollIntoView({ block: "nearest" });
  }, [phase, shown]);

  function start() {
    setShown(1);
    setPhase("watch");
  }
  function restart() {
    setCut([]); setSay(null); setNote({}); setSent(false); setPhase("page");
  }

  return (
    <Toy
      title="Try an order page on your neighbor"
      goal={
        <>
          You own a bakery with two shops, and you want people to be able to order cakes online. Cakes can only be picked up at Dock Street, where the kitchen is. Last month, two people who had ordered by phone went to Main Street, and their birthday cakes weren&apos;t there. An agent has built you a rough order page, and your neighbor Nadia has five minutes to try it. <b>Find out if she notices which shop to go to, then write down what you learned.</b>
        </>
      }
      note="The bakery, the page and Nadia are made up."
    >
      <div ref={root} className="tester-root">
        {phase === "page" && (
          <>
            <h4 ref={head} tabIndex={-1} className="tester-h">1. Get the page ready</h4>
            <p className="tester-ask">
              <b>You asked the agent for this:</b> “A page for ordering a lemon cake for a day I pick. It has to say that cakes are picked up at Dock Street.”
            </p>
            <p className="tester-how">This is what it built. Tap a part to take it out, and tap it again to put it back. Then choose what to say to Nadia.</p>
            <div className="tester-set">
              <ul className="tester-phone" aria-label="The page the agent built">
                {PARTS.map(({ id }) => {
                  const out = cut.includes(id);
                  return (
                    <li key={id} className={out ? "is-out" : ""}>
                      <button type="button" className="tester-part" onClick={() => setCut(out ? cut.filter((x) => x !== id) : [...cut, id])}>
                        <span className={`tester-art is-${id}`}>{ART[id]}</span>
                        <span className="tester-act">{out ? "Put back" : "Take out"}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div>
                <fieldset className="tester-says">
                  <legend className="toy-seg-l">What will you say to Nadia?</legend>
                  {SAYS.map((s) => (
                    <label key={s.id}>
                      <input type="radio" name={`${name}-say`} checked={say === s.id} onChange={() => setSay(s.id)} />
                      <span>“{s.text}”</span>
                    </label>
                  ))}
                </fieldset>
                {say && <Button size="sm" onClick={start}>Hand Nadia the page</Button>}
              </div>
            </div>
          </>
        )}

        {phase === "watch" && w && (
          <>
            <h4 className="tester-h">2. Watch Nadia use it</h4>
            <div className="tester-ctl">
              <button
                type="button"
                ref={main}
                className={buttonClass("primary", "sm")}
                onClick={() => (!over ? setShown(shown + 1) : setPhase(useful ? "write" : "page"))}
              >
                {!over ? (shown < w.steps.length ? "Keep watching" : "Ask which shop she'll go to") : useful ? "Write down what you learned" : "Change something and test again"}
              </button>
            </div>
            <p className="tester-told"><b>You say:</b> “{SAYS.find((s) => s.id === say)!.text}”</p>
            <div role="log" aria-label="What Nadia does">
              <ol className="tester-phone is-live">
                {PARTS.map(({ id }) => {
                  const i = w.steps.findIndex((s) => s.part === id);
                  const seen = i >= 0 && i < shown;
                  const gone = cut.includes(id);
                  if (gone && !seen) return null;
                  const now = i === shown - 1;
                  return (
                    <li key={id} className={seen ? "is-seen" : ""} data-now={now || undefined}>
                      <div className="tester-part"><span className={`tester-art is-${id}`}>{gone ? "You took this out." : ART[id]}</span></div>
                      {seen && (
                        <p className="tester-quote">
                          <HoloIcon name="eye" />
                          <span>{w.steps[i].text}</span>
                        </p>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>
            <div role="status" data-now={over || undefined} className="tester-end">
              {over && (
                <>
                  <p className="tester-answer"><b>You:</b> “Which shop will you go to for your cake?”<br /><b>Nadia:</b> “{w.answer}”</p>
                  <p className="tester-out" data-tone={useful ? "teal" : "amber"}>
                    <HoloIcon name={useful ? "check" : "warning"} />
                    <span><b>{useful ? "You learned something." : "This test didn't tell you much."}</b> {w.why}</span>
                  </p>
                </>
              )}
            </div>
          </>
        )}

        {phase === "write" && w && (
          <>
            <h4 ref={head} tabIndex={-1} className="tester-h">3. Tell Omar what you learned</h4>
            <p>Omar runs the Main Street shop. He wasn&apos;t there, so he&apos;ll decide what to do next from your note. Nadia said “{w.answer}”</p>
            <div className="tester-pieces">
              {(Object.keys(NOTE) as Slot[]).map((slot) => (
                <fieldset key={slot}>
                  <legend className="toy-seg-l">{NOTE[slot].label}</legend>
                  {NOTE[slot].options.map((o) => (
                    <label key={o.id}>
                      <input type="radio" name={`${name}-${slot}`} checked={note[slot] === o.id} onChange={() => { setNote({ ...note, [slot]: o.id }); setSent(false); }} />
                      <span>{o.text}</span>
                    </label>
                  ))}
                </fieldset>
              ))}
            </div>
            <p className="tester-note">
              <Piece text={pieceOf("who", note)} /> <Piece text={pieceOf("did", note)} />. We still don&apos;t know <Piece text={pieceOf("open", note)} />.
            </p>
            <div className="toy-row">
              <Button size="sm" disabled={!ready} onClick={() => setSent(true)}>Send it to Omar</Button>
              <Button size="sm" variant="ghost" onClick={restart}>Start over</Button>
            </div>
            <div role="status" className="tester-end">
              {reply && (
                <>
                  <p className="tester-answer"><b>Omar:</b> “{reply.says}”</p>
                  <p className="tester-out" data-tone={reply.ok ? "teal" : "amber"}>
                    <HoloIcon name={reply.ok ? "flag" : "warning"} />
                    <span><b>{reply.ok ? "That's an honest note." : "Change your note."}</b> {reply.then}</span>
                  </p>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </Toy>
  );
}

const Piece = ({ text }: { text?: string }) => (text ? <b>{text}</b> : <span className="tester-gap"><span className="sr-only">not chosen yet</span></span>);
