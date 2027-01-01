"use client";

import { Fragment, useState } from "react";
import { Segments } from "@/components/toys/toy";
import { HoloFigure } from "./holo";
import "@/components/toys/toys.css";
import "./approaches.css";

const ASKS = {
  looks: {
    ask: "“Make me three versions of the page.”",
    cards: [
      { name: "Light lines", text: "A list of names to tick.", art: "list", style: "a" },
      { name: "Cards", text: "The same list, in boxes.", art: "list", style: "b" },
      { name: "Big and bold", text: "The same list, in larger type.", art: "list", style: "c" },
    ],
    say: "You can choose a favorite, but each of these makes you look for a name in a long list. If that's what slows you down, all three have the same problem.",
  },
  ideas: {
    ask: "“Make me three versions that find the right person in three different ways. Keep them plain, and tell me when each would be a bad choice.”",
    cards: [
      { name: "You look", text: "A list of names to tick. Bad when the list is long.", art: "list", style: "a" },
      { name: "You type", text: "Two letters bring up the name. Bad with cold, wet hands.", art: "type", style: "a" },
      { name: "They show you", text: "Each family has a number, and you press it. Bad if people forget theirs.", art: "pad", style: "a" },
    ],
    say: "Now you have a real choice, because each one works on a different day. Try all three in the place where you'll use them, and see which one gets in your way least.",
  },
} as const;
type Ask = keyof typeof ASKS;

/** U4.4: the same request, worded for looks and then for approaches. */
export function Approaches() {
  const [on, setOn] = useState<Ask>("looks");
  const a = ASKS[on];
  return (
    <HoloFigure title="Ask for different ideas, or you'll get one idea in three styles">
      <div className="toy-plainseg">
        <Segments label="What you ask for" value={on} onChange={setOn} options={[{ value: "looks", label: "Three versions" }, { value: "ideas", label: "Three approaches" }] as const} />
      </div>
      <div aria-live="polite">
        <p className="hz-ap-ask">{a.ask}</p>
        <ul className="hz-ap">
          {a.cards.map((c) => (
            <li key={c.name}>
              <Art kind={c.art} style={c.style} />
              <p>
                <b>{c.name}</b>
                <span>{c.text}</span>
              </p>
            </li>
          ))}
        </ul>
        <p>{a.say}</p>
      </div>
    </HoloFigure>
  );
}

function Art({ kind, style }: { kind: "list" | "type" | "pad"; style: "a" | "b" | "c" }) {
  const h = style === "c" ? 9 : 4;
  return (
    <svg viewBox="0 0 72 104" aria-hidden="true">
      <rect className="hz-b" x="2" y="2" width="68" height="100" rx="5" />
      {kind === "list" &&
        [0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            {style === "b" && <rect className="hz-q" x="8" y={10 + i * 18} width="56" height="14" />}
            <rect className="is-fill" x="13" y={(style === "c" ? 12 : 15) + i * 18} width={[30, 22, 27, 18, 25][i]} height={h} />
            <rect className="hz-l" x="52" y={12 + i * 18} width="9" height="9" />
          </g>
        ))}
      {kind === "type" && (
        <>
          <rect className="hz-l" x="10" y="14" width="52" height="16" />
          <text className="hz-ap-t" x="15" y="27">
            Ok
          </text>
          <rect className="is-fill" x="13" y="45" width="30" height="5" />
          <rect className="hz-l" x="52" y="42" width="9" height="9" />
        </>
      )}
      {kind === "pad" &&
        Array.from({ length: 9 }, (_, i) => (
          <text key={i} className="hz-ap-t" x={19 + (i % 3) * 17} y={34 + Math.floor(i / 3) * 24} textAnchor="middle">
            {i + 1}
          </text>
        ))}
    </svg>
  );
}

const BANDS = [
  { tone: "red", name: "It could hurt somebody", text: "Eve gets eggs. Two families go home with no box.", when: "Fix it before anyone uses it" },
  { tone: "amber", name: "It slows you down every time", text: "You scroll for each of the sixteen names.", when: "Fix it if you have the time" },
  { tone: "azure", name: "You'd like it better another way", text: "A different green. A nicer font.", when: "Leave it, and see if it still bothers you in a month" },
] as const;

/** U4.4: where to stop. */
export function WhereToStop() {
  return (
    <HoloFigure title="Work from the top, and stop at the line">
      <ol className="hz-stop">
        {BANDS.map((b, i) => (
          <Fragment key={b.name}>
            <li data-tone={b.tone}>
              <div>
                <b>{b.name}</b>
                <span>{b.text}</span>
              </div>
              <p>{b.when}</p>
            </li>
            {i === 0 && <li className="hz-stop-line">Once that&apos;s clear, it&apos;s good enough to use</li>}
          </Fragment>
        ))}
      </ol>
    </HoloFigure>
  );
}
