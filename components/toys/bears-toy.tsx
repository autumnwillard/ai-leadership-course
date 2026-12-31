"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import {
  can, ending, GROUND, HABITS, has, holds, news, OPEN, over, step, WEEKS,
  type GroundId, type Habit, type HabitId, type Move, type Shop,
} from "./bears-model";
import { Toy } from "./toy";
import "./bears.css";

const EACH = 5;

function Bear() {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="4.5" cy="5" r="2.7" /><circle cx="15.5" cy="5" r="2.7" /><circle className="is-face" cx="10" cy="11" r="7.2" /><ellipse cx="10" cy="13.6" rx="2.8" ry="2.1" /><path d="M7.2 9.3V9.7M12.8 9.3V9.7M10 13V13.2" /></svg>;
}

function Group({ name, n, tone }: { name: string; n: number; tone: string }) {
  return (
    <li data-tone={tone}>
      <p><b>{n}</b> <span>{name}</span></p>
      <div aria-hidden="true">{Array.from({ length: Math.ceil(n / EACH) }, (_, i) => <Bear key={i} />)}</div>
    </li>
  );
}

/** A habit is a block. What it stands on is drawn once you've looked, and in your hospital a missing post makes it lean. */
function Block({ habit, seen, shop }: { habit: Habit; seen: boolean; shop: Shop }) {
  const cut = !!habit.cut && has(shop, habit.cut.id);
  const mine = cut || has(shop, habit.id);
  const posts = cut ? habit.posts.filter((p) => p.build) : habit.posts;
  const missing = mine && posts.some((p) => !holds(shop, p));
  const w = cut ? 44 : 84, left = 50 - w / 2, floor = posts.length === 0;
  return (
    <svg viewBox="0 0 100 70" aria-hidden="true" className="bears-block" data-mine={mine || undefined} data-lean={missing || undefined}>
      <path className="is-ground" d="M2 66H98" />
      {posts.map((p, i) => {
        const x = posts.length === 1 ? 50 : 24 + i * 52;
        return <path key={p.text} className="is-post" data-gone={(mine && !holds(shop, p)) || undefined} data-hid={!seen || undefined} d={`M${x - 7} 66V32H${x + 7}V66`} />;
      })}
      {!seen && !floor && <><path className="is-cloth" d="M8 32V66H92V32" /><text x="50" y="57">?</text></>}
      <rect className="is-top" x={left} y={floor ? 45 : 11} width={w} height="20" />
    </svg>
  );
}

function verdict(h: Habit, s: Shop) {
  const cut = !!h.cut && has(s, h.cut.id);
  if (!cut && !has(s, h.id)) return null;
  const firm = (cut ? h.posts.filter((p) => p.build) : h.posts).every((p) => holds(s, p));
  return { firm, text: cut ? `Cut to size: ${h.cut!.name.toLowerCase()}.` : "Copied." };
}

export function BearsToy() {
  const [shop, setShop] = useState(OPEN);
  const [seen, setSeen] = useState<HabitId[]>([]);
  const head = useRef<HTMLHeadingElement>(null);
  const last = shop.log.at(-1);
  const end = over(shop) ? ending(shop) : null;
  const ground = (Object.keys(GROUND) as GroundId[]).filter((id) => HABITS.some((h) => seen.includes(h.id) && h.posts.some((p) => p.build === id)) || (id === "watch" && seen.includes("looks")));

  const go = (to: Shop) => {
    flushSync(() => setShop(to));
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest" });
  };
  const act = (m: Move, label: string, about: string, main = false) => (
    <button type="button" className={buttonClass(main ? "secondary" : "ghost", "sm")} disabled={!can(shop, m)} onClick={() => go(step(shop, m))}>
      {label} <span className="sr-only">{about}</span>
    </button>
  );

  return (
    <Toy
      title="Borrow from the famous hospital"
      goal={<>You and your colleague Oda run a small toy hospital with four volunteer helpers. Make one change a week, for eight weeks. <b>Get down to 10 toys waiting or fewer, and never send one home with a loose part.</b></>}
      note="Both hospitals and all their numbers are made up. Each bear in the picture stands for up to five toys."
    >
      <div className="bears-now" data-tone={end?.tone}>
        <h4 ref={head} tabIndex={-1}>{end ? end.title : `Week ${shop.week + 1} of ${WEEKS}`}</h4>
        <div role="status">
          {end ? <><p>{end.text}</p>{end.cost && <p><b>What it cost:</b> {end.cost}</p>}</> : <p>{news(shop) || "30 toys are waiting, and 30 more come in every week. You look over every toy that a helper mends, because 1 in 5 has something loose."}</p>}
        </div>
        {end && <div className="toy-row"><button type="button" className={buttonClass("primary", "sm")} onClick={() => go(OPEN)}>Start over</button></div>}
      </div>

      <ul className="bears-line" aria-label="Your hospital">
        <Group name="waiting to go home" n={shop.waiting} tone="amber" />
        <Group name="of those, mended but not looked over" n={last?.pile ?? 0} tone="azure" />
        <Group name="went home last week" n={last?.home ?? 0} tone="teal" />
      </ul>

      <h4 className="bears-h">What the famous hospital does</h4>
      <ul className="bears-habits">
        {HABITS.map((h) => {
          const known = seen.includes(h.id), v = verdict(h, shop);
          return (
            <li key={h.id} data-mine={!!v || undefined}>
              <Block habit={h} seen={known || h.posts.length === 0} shop={shop} />
              <div>
                <b>{h.name}</b>
                <p>{h.text}</p>
                {v && <p className="bears-v" data-firm={v.firm || undefined}>{v.text} {v.firm ? "It stands." : "Something under it is missing."}</p>}
              </div>
              {known && (
                <div className="bears-under">
                  {h.posts.length === 0 ? <p>Nothing. It stands on the floor, and it would in any hospital.</p> : (
                    <ul>{h.posts.map((p) => <li key={p.text} data-have={holds(shop, p) || undefined} data-never={p.never ? "" : undefined}><b>{holds(shop, p) ? "You have this" : p.never ? "You can't have this" : "You could build this"}</b> {p.text}. {p.never}</li>)}</ul>
                  )}
                  {h.cut && !v && <p><b>{h.cut.name}.</b> {h.cut.text}</p>}
                </div>
              )}
              {!end && !v && (
                <div className="bears-do">
                  {act(h.id, "Copy it", h.name)}
                  {known && h.cut && act(h.cut.id, "Cut it to size", h.cut.name, true)}
                  {!known && <button type="button" className={buttonClass("ghost", "sm")} onClick={() => setSeen([...seen, h.id])}>Look underneath <span className="sr-only">{h.name}</span></button>}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {ground.length > 0 && !end && (
        <>
          <h4 className="bears-h">What you could build first</h4>
          <ul className="bears-ground">
            {ground.map((id) => (
              <li key={id}>
                <div><b>{GROUND[id].name}</b><p>{GROUND[id].text} {GROUND[id].under}</p></div>
                {has(shop, id) && !(id === "stand" && shop.building) ? <p className="bears-v" data-firm={!(id === "stand" && shop.blind) || undefined}>{id === "stand" && shop.blind ? "Built, but it misses half." : "Done."}</p> : act(id, shop.building && id === "stand" ? "Finish it" : id === "stand" ? "Build it" : "Do it", GROUND[id].name, true)}
              </li>
            ))}
          </ul>
        </>
      )}
      {!end && <div className="toy-row">{act("mend", "Just mend toys", "no change this week")}<span className="text-dim">No change this week. Looking underneath takes no time.</span></div>}
    </Toy>
  );
}
