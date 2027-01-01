"use client";

import { useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { board, EMPTY, FAMILY, FAULTS, flag, KINDS, machine, MOST, press, size, sum, words, type FaultId, type Group, type Kind } from "./pool-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./pool.css";

const FOUND: Record<FaultId, string> = {
  baby: "It charged $3 for a child under 5, who should get in free.",
  family: "With a family ticket, it let extra children in free.",
  off: "When somebody left the group, the price stayed the same.",
};

export function PoolToy() {
  const [group, setGroup] = useState<Group>(EMPTY);
  const [shown, setShown] = useState(0);
  const [found, setFound] = useState<FaultId[]>([]);
  const [say, setSay] = useState<{ tone: "good" | "no" | "plain"; text: string } | null>(null);
  const [asked, setAsked] = useState(false);
  const status = useRef<HTMLParagraphElement>(null);
  const done = found.length === FAULTS.length;

  const change = (kind: Kind, by: 1 | -1) => {
    const next = press(group, shown, kind, by, found);
    setGroup(next.group);
    setShown(next.shown);
    setSay(null);
  };
  const empty = () => {
    setGroup(EMPTY);
    setShown(0);
    setSay(null);
  };
  const wrong = () => {
    const f = flag(group, shown, found);
    const right = `The board gives $${board(group)}: ${sum(group)}.`;
    if (!f) return setSay({ tone: "no", text: `The machine is right about this one. ${right}` });
    const now = [...found, f];
    setFound(now);
    const price = machine(group, now);
    setShown(price);
    setSay({
      tone: "good",
      text: `You found one. ${right} The agent has fixed that${price === board(group) ? `, and the machine now says $${price}.` : `, but the machine says $${price}, so something else is wrong as well.`}`,
    });
    if (now.length === FAULTS.length) status.current?.scrollIntoView({ block: "nearest" });
  };

  return (
    <Toy
      title="Test the ticket machine"
      goal={
        <>
          You run a swimming pool, and it opens in ten minutes. An agent has set up the new ticket machine. “I tested it,” it says. “One adult pays $6, and a family of four pays $15.” Both are right, but the machine has three faults. <b>Put groups together and compare the price with your board. When the machine is wrong, say so.</b>
        </>
      }
      note="The pool and its prices are made up."
    >
      <div className="pool">
        <div className="pool-board">
          <h4>Your price board</h4>
          <dl>
            {KINDS.map((k) => (
              <div key={k.id}>
                <dt>{k.board}</dt>
                <dd>{k.price ? `$${k.price}` : "Free"}</dd>
              </div>
            ))}
            <div>
              <dt>
                Family ticket <small>2 adults and 2 children. Anybody else in the group pays the usual price.</small>
              </dt>
              <dd>${FAMILY}</dd>
            </div>
          </dl>
        </div>

        <div className="pool-machine">
          <h4>The machine</h4>
          <p className="pool-price" aria-live="polite">
            <span>{size(group) ? words(group) : "Who's coming in?"}</span>
            <strong>${shown}</strong>
          </p>
          <ul>
            {KINDS.map((k) => (
              <li key={k.id}>
                <span>{k.board}</span>
                <button type="button" aria-label={`Take off: ${k.board}`} disabled={!group[k.id]} onClick={() => change(k.id, -1)}>
                  <Minus aria-hidden />
                </button>
                <b>{group[k.id]}</b>
                <button type="button" aria-label={`Add: ${k.board}`} disabled={size(group) >= MOST} onClick={() => change(k.id, 1)}>
                  <Plus aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          <div className="toy-row">
            <button type="button" className={buttonClass("primary", "sm")} disabled={done || (!size(group) && !shown)} onClick={wrong}>
              That price is wrong
            </button>
            <button type="button" className={buttonClass("ghost", "sm")} disabled={!size(group) && !shown} onClick={empty}>
              New group
            </button>
          </div>
        </div>
      </div>

      <p ref={status} className="toy-say" role="status" data-tone={say?.tone}>
        {say?.text ?? (found.length ? "Try a different kind of group, or use the machine in a different way." : "Work out the price from the board first, and then look at the machine.")}
      </p>

      <ol className="pool-found" aria-label={`Faults found: ${found.length} of ${FAULTS.length}`}>
        {FAULTS.map((_, i) => (
          <li key={i} data-on={!!found[i] || undefined}>
            <HoloIcon name={found[i] ? "check" : "search"} />
            <span>{found[i] ? FOUND[found[i]] : "Not found yet"}</span>
          </li>
        ))}
      </ol>

      {done ? (
        <p className="toy-win">
          That&apos;s all three. You found them without seeing any code, because you had a board that told you the right price. The agent had tried two groups that were easy to get right, and it never took anybody off.
        </p>
      ) : (
        <div className="toy-row">
          <button type="button" className={buttonClass("ghost", "sm")} aria-expanded={asked} onClick={() => setAsked(!asked)}>
            Ask the agent what it didn&apos;t check
          </button>
          {asked && <p className="pool-asked">“I didn&apos;t try children under 5, more than four people, or what happens when somebody leaves the group.”</p>}
        </div>
      )}
    </Toy>
  );
}
