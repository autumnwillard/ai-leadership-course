"use client";

import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { Toy } from "./toy";
import { covers, FEATURES, NEEDED, PRODUCTS, productOf, WEEK, type ProductId } from "./tryout-model";
import "@/components/visuals/visuals.css";
import "./tryout.css";

export function TryoutToy() {
  const [before, setBefore] = useState<ProductId | null>(null);
  const [after, setAfter] = useState<ProductId | null>(null);
  const [ran, setRan] = useState(false);
  const head = useRef<HTMLHeadingElement & HTMLLegendElement>(null);
  const uid = useId();
  const picked = ran ? after : before;
  const go = (change: () => void) => {
    flushSync(change);
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest" });
  };
  return (
    <Toy
      title="Choose, try it for a week, choose again"
      goal={<>You run a tool library: 200 members pay once a year and borrow drills and ladders. You&apos;ve kept track of the loans on paper. <b>Choose the product you&apos;d buy today. Then use a quick version for a week, and see if you&apos;d still buy it.</b></>}
      note="The library, the products and the prices are made up."
    >
      {ran && (
        <section className="tryout-week">
          <h4 ref={head} tabIndex={-1}>Your week with the quick version</h4>
          <ol>
            {WEEK.map((d) => (
              <li key={d.day} data-need={d.needs ? true : undefined}>
                <HoloIcon name={d.needs ? "flag" : "cross"} />
                <p><b>{d.day}.</b> {d.text} <em>{d.needs ? `You need: ${FEATURES[d.needs].toLowerCase()}` : "You don't need this"}</em></p>
              </li>
            ))}
          </ol>
        </section>
      )}
      <fieldset className="tryout-shop">
        <legend ref={ran ? undefined : head} tabIndex={-1}>{ran ? "Which one now?" : "Which one would you buy today?"}</legend>
        {PRODUCTS.map((p) => (
          <label key={p.id}>
            <input type="radio" name={`${uid}${ran}`} checked={picked === p.id} onChange={() => (ran ? setAfter : setBefore)(p.id)} />
            <span className="tryout-name"><b>{p.name}</b> <em>${p.price} a month</em></span>
            {ran && p.id === before && <small>Your first choice</small>}
            <ul>
              {p.has.map((f) => (
                <li key={f} data-need={(ran && NEEDED.includes(f)) || undefined}>{FEATURES[f]}{ran && NEEDED.includes(f) && <b> needed</b>}</li>
              ))}
            </ul>
          </label>
        ))}
      </fieldset>
      <p role="status" className={ran && after && covers(after) === NEEDED.length ? "toy-win" : "toy-say"}>{ran && after && <Verdict before={before!} after={after} />}</p>
      <div className="toy-row">
        {ran ? (
          <button type="button" className={buttonClass("ghost", "sm")} onClick={() => go(() => { setRan(false); setBefore(null); setAfter(null); })}>Start over</button>
        ) : (
          <button type="button" className={buttonClass("primary", "sm")} disabled={!before} onClick={() => go(() => setRan(true))}>Use a quick version for a week</button>
        )}
      </div>
    </Toy>
  );
}

function Verdict({ before, after }: { before: ProductId; after: ProductId }) {
  const n = covers(after), p = productOf(after), all = NEEDED.length;
  if (n < all) return <>{p.name} does {n || "none"} of the {all} things the week showed you need. You&apos;d still have {n ? "drills without chargers" : "every problem from this week"}, and a bill.</>;
  if (before === after) return <>You&apos;d chosen {p.name} from the start. Now you know why it fits, and what you&apos;d have missed in the others. It has no payments or map, and you know that you can live without them.</>;
  return <>{p.name} does all {all}, for ${productOf(before).price - p.price} a month less than {productOf(before).name}. It has no payments or map, and you know that you can live without them. The quick version can go. It has done its job.</>;
}
