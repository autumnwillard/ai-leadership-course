"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import { costOf, ending, GOAL, MINUTES, roomFor, STATIONS, type Kind, type Left, type StationId, type Way } from "./studio-model";
import { Toy } from "./toy";
import "./studio.css";

const WAYS: Way[] = ["say", "note", "build"];
const HERE: Record<StationId, string> = { window: "A practice corner", table: "A measuring stick", glaze: "Only one bucket", kiln: "A latch" };
const TITLE: Record<Kind, string> = {
  gone: "Everybody had to learn it again",
  kiln: "The kiln was opened too soon",
  small: "The kiln was fine, and too much else wasn't",
  bowls: "18 good pots, and two students to call",
  plates: "18 good pots, and two plates to make again",
};

const bowl = (x: number, y: number) => `M${x} ${y}h16q0 11-8 11t-8-11`;
/** Each spot on a 150 by 128 grid. `built` is what appears when you change the room itself. */
const ART: Record<StationId, { base: ReactNode; built: ReactNode; gone?: ReactNode }> = {
  window: {
    base: <><path d="M56 12H100V52H56ZM78 12V52M56 32H100" className="is-quiet" /><path d="M44 80H112M52 80V122M104 80V122" /><path d={[46, 63, 80, 97].map((x) => bowl(x - 1, 68)).join("")} /></>,
    built: <><path d="M4 96H36M9 96V122M31 96V122" /><path d="M10 95Q12 82 20 84T31 95Z" /></>,
  },
  table: {
    base: <><path d="M40 84H112M48 84V122M104 84V122" /><path d="M62 74H92L88 83H66ZM58 74H96M66 65H88M66 65L62 74M88 65L92 74M62 65H92" /></>,
    built: <path d="M62 14H98V32H86V24H74V32H62ZM80 14V7" />,
  },
  glaze: {
    base: <path d="M80 86H112L108 122H84ZM80 86Q96 74 112 86M84 98H108" />,
    built: <path d="M38 62H112M44 62V70M106 62V70M54 62V50H64V62M84 62V50H94V62" />,
    gone: <path d="M38 86H70L66 122H42ZM38 86Q54 74 70 86M42 98H66" />,
  },
  kiln: {
    base: <><path d="M44 122V52Q44 40 56 40H98Q110 40 110 52V122M40 122H114M54 64H100V112H54ZM70 40V22H84V40" /><path d="M62 88H92M62 104H92M64 88v-8h7v8M75 88v-8h7v8M64 104v-8h7v8M75 104v-8h7v8M86 104v-8h4v8" className="is-quiet" /></>,
    built: <path d="M94 82H118V96H94ZM100 82V77A6 6 0 0 1 112 77V82" />,
  },
};

function Scene({ id, way, person, bad }: { id: StationId; way?: Way; person?: boolean; bad?: boolean }) {
  const { base, built, gone } = ART[id];
  return (
    <svg viewBox="0 0 150 128" aria-hidden="true" className="studio-art" data-bad={bad || undefined}>
      <path d="M0 122H150" className="is-quiet" />
      {base}
      {gone && <g className={way === "build" ? "is-gone" : undefined}>{gone}</g>}
      {id === "kiln" && <circle cx="104" cy="56" r="3" className="studio-light" />}
      {way === "note" && <g className="is-new"><path d="M10 14H36V46H10ZM15 23H31M15 30H31M15 37H25" /><circle cx="23" cy="14" r="2" /></g>}
      {way === "build" && <g className="is-new">{built}</g>}
      {person && <g className="is-person"><circle cx="133" cy="62" r="7" /><path d="M122 122V88Q122 74 133 74T144 88V122" /></g>}
    </svg>
  );
}

function Pots({ total, lost }: { total: number; lost: number }) {
  return (
    <span className="studio-pots" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <svg key={i} viewBox="0 0 20 16" data-lost={i >= total - lost || undefined}>
          <path d="M2 3H18Q18 14 10 14T2 3" />
          {i >= total - lost && <path d="M9 1L12 6L8 9L11 14" />}
        </svg>
      ))}
    </span>
  );
}

export function StudioToy() {
  const [left, setLeft] = useState<Left>({});
  /** 0 to 3 are the evenings, and 4 is when you come home. */
  const [day, setDay] = useState(0);
  const head = useRef<HTMLHeadingElement>(null);
  const uid = useId();

  const go = (to: number, reset?: Left) => {
    flushSync(() => {
      if (reset) setLeft(reset);
      setDay(to);
    });
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest" });
  };

  const now = STATIONS[day];
  const home = !now;
  const spare = MINUTES - costOf(left);
  const end = ending(left);

  return (
    <Toy
      title="Leave the studio to strangers"
      goal={
        <>
          You run a small pottery studio, and next week you&apos;re away. A volunteer will come in each day. None of them has been there before, and they never meet each other. This week you can watch four others, and you have 90 minutes in all to leave something behind for the next ones. <b>Come home to at least {GOAL} good pots out of 20.</b>
        </>
      }
      note="The studio, the minutes and the pots are made up."
    >
      <ul className="studio-room" aria-label="The studio">
        {STATIONS.map((s, i) => {
          const way = left[s.id];
          const lost = home ? s.later[way ?? "say"].lost : 0;
          return (
            <li key={s.id} data-now={i === day || undefined} data-bad={lost > 0 || undefined}>
              <Scene id={s.id} way={way} person={i === day || home} bad={lost > 0} />
              <b>{s.name}</b>
              <small data-on={(way && way !== "say") || undefined}>{way === "build" ? HERE[s.id] : way === "note" ? "A note" : "Nothing left here"}</small>
              <Pots total={s.pots} lost={lost} />
              <small>{home ? `${s.pots - lost} of ${s.pots} good` : `${s.pots} pots next week`}</small>
            </li>
          );
        })}
      </ul>

      {now ? (
        <div className="studio-panel">
          <div className="studio-top">
            <h4 ref={head} tabIndex={-1}>{now.day}: {now.job.toLowerCase()}</h4>
            <span className="studio-mins" aria-hidden="true">
              {Array.from({ length: MINUTES / 10 }, (_, i) => <i key={i} data-on={i < spare / 10 || undefined} />)}
            </span>
            <p role="status"><b>{spare} minutes</b> left{day < 3 && ` for ${day === 2 ? "tonight and Thursday" : `tonight and ${3 - day} more evenings`}`}</p>
          </div>
          <p>{now.saw}</p>
          <div className="studio-ways" role="radiogroup" aria-labelledby={`${uid}q`}>
            <span id={`${uid}q`}>What do you do about it?</span>
            {WAYS.map((w) => {
              const c = now.ways[w], short = c.mins > roomFor(left, now.id);
              return (
                <label key={w} data-short={short || undefined}>
                  <input type="radio" name={`${uid}w`} disabled={short} checked={left[now.id] === w} onChange={() => setLeft({ ...left, [now.id]: w })} />
                  <span><b>{c.name}</b> <i>{c.mins ? `${c.mins} minutes` : "No time at all"}{short && ", more than you have"}</i><small>{c.text}</small></span>
                </label>
              );
            })}
          </div>
          <div className="toy-row">
            <button type="button" className={buttonClass("primary", "sm")} disabled={!left[now.id]} onClick={() => go(day + 1)}>
              {day < 3 ? "Close for the night" : "Go away for a week"}
            </button>
            {day > 0 && <button type="button" className={buttonClass("ghost", "sm")} onClick={() => go(0, {})}>Start over</button>}
          </div>
        </div>
      ) : (
        <div className="studio-panel studio-end" data-tone={end.won ? "teal" : end.kind === "small" ? "amber" : "red"}>
          <h4 ref={head} tabIndex={-1}>{TITLE[end.kind]}</h4>
          <ol>
            {STATIONS.map((s) => {
              const r = s.later[left[s.id] ?? "say"];
              return (
                <li key={s.id} data-bad={r.lost > 0 || undefined}>
                  <b>{s.next}, {s.job.toLowerCase()}</b>
                  <p>{r.what}</p>
                  <span>{r.lost ? `${r.lost} lost` : "None lost"}</span>
                </li>
              );
            })}
          </ol>
          <p role="status"><b>{end.good} of 20 good.</b> <Verdict {...end} /></p>
          <div className="toy-row">
            <button type="button" className={buttonClass("primary", "sm")} onClick={() => go(0, {})}>Try another week</button>
          </div>
        </div>
      )}
    </Toy>
  );
}

function Verdict({ kind, spare }: ReturnType<typeof ending>) {
  if (kind === "gone") return <>Telling people worked while they were in the room. The next person had never met them, so it was as if you&apos;d said nothing. What could you leave behind instead?</>;
  if (kind === "kiln")
    return <>The kiln held the most pots, and it goes wrong in a second. Neither a word nor a note stops somebody who&apos;s in a hurry. A latch takes 40 minutes{spare >= 40 ? ", and you had them." : ", so you'd have to spend less on the evenings before it."}</>;
  if (kind === "small") return <>The latch did its work, but the smaller losses add up.{spare >= 10 && ` You still had ${spare} minutes, too.`} Some mistakes are hard to describe in a note, like a plate that looks finished and isn&apos;t. Which of those could the room itself prevent?</>;
  if (kind === "bowls") return <>The two broken bowls belonged to students, so you owe two people an apology. Saving those as well would have taken more than your 90 minutes. If you&apos;d rather lose something of your own, there&apos;s another way to do it.</>;
  return <>You chose to protect the students&apos; bowls, and paid for it with two plates of your own. Saving those as well would have taken more than your 90 minutes. There&apos;s another good way, if you&apos;d rather get the plates right.</>;
}
