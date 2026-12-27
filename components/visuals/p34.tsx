import type { ReactNode } from "react";
import { HoloFigure, Projector } from "./holo";
import { HoloGlyph } from "./icons";
import { HoloSteps } from "./steps";
import "./p34.css";

const cap = (rem: number) => ({ maxWidth: `${rem}rem` });

/** P3.1: the prototype lights one route. The forks off it are what writing is for. */
export function OnePath() {
  const stops = [
    { x: 58, icon: "note", name: "Pick a visit", a: "Third move of", b: "this booking?" },
    { x: 170, icon: "clock", name: "New time", a: "Someone just", b: "took it?" },
    { x: 282, icon: "check", name: "Moved", a: "One session or", b: "the whole series?" },
  ] as const;
  return (
    <HoloFigure title="What the prototype shows, and what you still have to write" caption="Some things don’t show on any screen, such as how fast the page must load and who may see whose appointments. Write those down too.">
      <svg viewBox="0 0 340 268" style={cap(30)} role="img" aria-label="The prototype shows three steps in a row: Pick a visit, New time, Moved. A dashed line leads from each step to a question it doesn't answer: is this the third move of this booking, did someone just take that time, and does one session move or the whole series? Written rules answer these.">
        <text className="hz-t is-k" x="170" y="18" textAnchor="middle">The prototype shows this</text>
        <path d="M86 64H142M198 64H254" stroke="var(--cyan)" strokeWidth="9" opacity="0.16" />
        <path className="hz-l" d="M86 64H142M198 64H254" />
        <path className="hz-run amb" d="M86 64H142M198 64H254" style={{ stroke: "var(--fg)" }} />
        {stops.map((s) => (
          <g key={s.name}>
            <g className="hz-g" data-tone={s.icon === "check" ? "teal" : "cyan"}>
              <HoloGlyph name={s.icon} x={s.x} y={64} size={54} />
            </g>
            <text className="hz-t" x={s.x} y="108" textAnchor="middle">{s.name}</text>
            <g data-tone="amber">
              <path className="hz-l" strokeDasharray="4 5" d={`M${s.x} 118V152`} />
              <circle cx={s.x} cy="166" r="13" className="hz-b" />
              <text className="hz-t is-k" x={s.x} y="171.5" textAnchor="middle">?</text>
              <text className="hz-t" x={s.x} y="202" textAnchor="middle" style={{ fontSize: 14.5 }}>{s.a}</text>
              <text className="hz-t" x={s.x} y="220" textAnchor="middle" style={{ fontSize: 14.5 }}>{s.b}</text>
            </g>
          </g>
        ))}
        <text className="hz-t is-k" data-tone="amber" x="170" y="258" textAnchor="middle">Written rules answer these</text>
      </svg>
    </HoloFigure>
  );
}

/** P3.2: two appointments, both "tomorrow", either side of the 24-hour line. */
export function DayLine() {
  return (
    <HoloFigure title="Both are tomorrow, but only one needs approval">
      <svg viewBox="0 0 340 330" style={cap(28)} role="img" aria-label="A timeline. Now is Tuesday 14:00. The knee assessment, Wednesday 11:30, is 21.5 hours away, so the office has to approve a change. The 24-hour line falls at Wednesday 14:00. The massage, Wednesday 16:00, is 26 hours away, so it moves straight away.">
        <rect x="88" y="84" width="252" height="132" fill="var(--amber)" opacity="0.07" />
        <rect x="88" y="216" width="252" height="100" fill="var(--teal)" opacity="0.09" />
        <path className="hz-q" d="M88 24V48M88 66V316" />
        <path className="hz-q" d="M80 52l16-6M80 66l16-6" />
        <text className="hz-t is-q" x="76" y="29" textAnchor="end">Tue 14:00</text>
        <circle cx="88" cy="24" r="6" fill="var(--cyan)" className="hz-g" />
        <text className="hz-t is-k" x="106" y="29">Now</text>
        <g data-tone="amber">
          <text className="hz-t is-q" x="76" y="147" textAnchor="end">Wed 11:30</text>
          <circle cx="88" cy="142" r="8" className="hz-b hz-g" />
          <text className="hz-t is-k" x="106" y="137">Knee assessment</text>
          <text className="hz-t" x="106" y="157">21.5 hours: needs approval</text>
        </g>
        <path d="M80 216H340" stroke="var(--cyan)" strokeWidth="9" opacity="0.18" />
        <path className="hz-l" d="M80 216H340" />
        <text className="hz-t is-q" x="76" y="221" textAnchor="end">Wed 14:00</text>
        <text className="hz-t is-k" x="332" y="206" textAnchor="end">24 hours from now</text>
        <g data-tone="teal">
          <text className="hz-t is-q" x="76" y="277" textAnchor="end">Wed 16:00</text>
          <circle cx="88" cy="272" r="8" fill="var(--teal)" className="hz-g" />
          <text className="hz-t is-k" x="106" y="267">Massage</text>
          <text className="hz-t" x="106" y="287">26 hours: moves straight away</text>
        </g>
      </svg>
    </HoloFigure>
  );
}

/** P3.2: what one colleague's result weighs. */
export function TestScale() {
  const cube = (x: number, y: number, s: number) => {
    const d = s * 0.28;
    return (
      <>
        <path className="hz-b hz-g" d={`M${x - s / 2} ${y - s}h${s}v${s}h${-s}z`} />
        <path className="hz-l" d={`M${x - s / 2} ${y - s}l${d} ${-d}h${s}l${-d} ${d}M${x + s / 2 + d} ${y - s - d}v${s}l${-d} ${d}`} />
      </>
    );
  };
  return (
    <HoloFigure title="A colleague's mistake tells you more than their success">
      <svg viewBox="0 0 340 196" style={cap(28)} aria-hidden="true">
        <Projector cx={170} cy={172} rx={74} beam={50} />
        <path className="hz-l hz-g" data-tone="azure" d="M170 110l-20 58h40z" />
        <path className="hz-l hz-g" d="M30 138L310 82" style={{ strokeWidth: 3 }} />
        <circle cx="170" cy="110" r="5" fill="var(--cyan)" />
        <g data-tone="red" transform="rotate(-11.3 74 129)">
          {cube(74, 128, 74)}
          <HoloGlyph name="cross" x={74} y={91} size={42} />
        </g>
        <g data-tone="teal" transform="rotate(-11.3 276 89)">
          {cube(276, 87, 26)}
          <HoloGlyph name="check" x={276} y={74} size={18} />
        </g>
      </svg>
      <div className="hz-p34-pair">
        <p data-tone="red">
          <b>They got it wrong</b>
          You&apos;ve found a real problem. If someone paying close attention missed it, clients in a hurry probably will too.
        </p>
        <p data-tone="teal">
          <b>They got it right</b>
          The page isn&apos;t obviously confusing. Clients could still get it wrong, so don&apos;t count on more than that.
        </p>
      </div>
    </HoloFigure>
  );
}

/** P3.3: the way a prototype gets out, and the way it should. */
export function EscapeRoute() {
  const steps: { label: string; text: ReactNode }[] = [
    { label: "You make a rough page", text: "It’s only meant to test one question. The data is made up, and nothing you do on it is saved." },
    { label: "A customer sees it", text: "Somebody shows it to a customer who needs something like it. Nothing on the page says it’s a test, so the customer thinks it’s a product." },
    { label: "A few rules make that less likely", text: "Every screen says it’s a prototype. The team knows who may show it to customers and what to say first. And it gets deleted on a set date." },
    { label: "If you want customers to use it", text: "Then it has to become a real product first, and for that it needs all four of these." },
  ];
  return (
    <HoloSteps title="How a prototype reaches customers" steps={steps}>
      <svg viewBox="0 0 340 230" style={cap(30)} role="img" aria-label="A prototype on the left and customers on the right, with a wall between them. One route goes over the top of the wall. The other goes through a gate in it.">
        <Projector cx={66} cy={186} rx={52} beam={60} />
        <Projector cx={278} cy={186} rx={52} beam={60} />
        <g data-tone="cyan">
          <rect className="hz-b hz-g" x="32" y="104" width="68" height="58" />
          <path className="hz-l" d="M32 118H100M40 111h2M47 111h2M42 130h48M42 140h30" />
          <path className="hz-l" d="M42 150h20" />
        </g>
        <g data-tone="azure">
          <HoloGlyph name="people" x={278} y={134} size={58} />
          <path className="hz-l hz-g" d="M164 58V104M180 58V104M164 58H180M164 164V204M180 164V204M164 204H180M164 104H180M164 164H180" />
        </g>
        <g data-tone="red" data-on="2" data-hide="">
          <path className="hz-l hz-g" d="M66 96C80 6 262 6 276 90" />
          <path className="hz-run amb" d="M66 96C80 6 262 6 276 90" style={{ stroke: "var(--fg)" }} />
          <path className="hz-l" d="M268 82l8 11 7-12" />
        </g>
        <g data-tone="amber" data-on="3 4" data-hide="">
          <path className="hz-l" strokeDasharray="4 5" d="M66 96C72 58 104 36 140 30" />
          <HoloGlyph name="lock" x={172} y={32} size={38} />
        </g>
        <g data-tone="amber" data-on="3" data-hide="">
          <rect x="24" y="76" width="84" height="22" className="hz-b" />
          <text className="hz-t is-k" x="66" y="92" textAnchor="middle">Prototype</text>
        </g>
        <g data-tone="teal" data-on="4" data-hide="">
          <rect x="24" y="76" width="84" height="22" className="hz-b" />
          <text className="hz-t is-k" x="66" y="92" textAnchor="middle">Product</text>
        </g>
        <g data-tone="teal" data-on="4" data-hide="">
          <path d="M108 134H232" stroke="var(--teal)" strokeWidth="9" opacity="0.18" />
          <path className="hz-l" d="M108 134H236" />
          <path className="hz-run amb" d="M108 134H232" style={{ stroke: "var(--fg)" }} />
          <path className="hz-l" d="M227 127l10 7-10 7" />
        </g>
        <g data-on="1 2 3" data-hide="" data-tone="azure">
          <path className="hz-l" d="M172 104V164" strokeWidth="3" />
        </g>
        <text className="hz-t" x="66" y="222" textAnchor="middle">Your page</text>
        <text className="hz-t" x="278" y="222" textAnchor="middle">Customers</text>
      </svg>
      <ul className="hz-p34-keys" data-on="4" data-tone="teal">
        {["An owner", "Security review", "Tests", "Support plan"].map((k) => (
          <li key={k}>{k}</li>
        ))}
      </ul>
    </HoloSteps>
  );
}

/** P4.1: each rule next to the example that tests it. A rule with no example is left to the agent. */
export function PinnedLines() {
  const rows = [
    { rule: "With 24 hours or more, the client can move it", row: "Client asks Tuesday 09:00 to move a Wednesday 09:00 appointment", out: "allow" },
    { rule: "With less than 24 hours, the office decides", row: "Client asks Tuesday 17:00 to move a Wednesday 09:00 appointment", out: "needs approval" },
  ];
  return (
    <HoloFigure title="If a rule has no example, no test can catch a wrong guess">
      <ul className="hz-p34-pins">
        {rows.map((r) => (
          <li key={r.rule} data-tone="teal">
            <div className="hz-card"><small>Your rule</small>{r.rule}</div>
            <span className="hz-p34-pin" aria-hidden="true"><i>✓</i></span>
            <div className="hz-card"><small>The example that tests it</small><span>{r.row}: <b>{r.out}</b></span></div>
          </li>
        ))}
        <li className="is-gap" data-tone="amber">
          <div className="hz-card"><small>Your rule</small>Handle recurring appointments sensibly</div>
          <span className="hz-p34-pin" aria-hidden="true"><i>?</i></span>
          <div className="hz-card"><small>No example, so the agent chooses</small><span>It might move one session, or <b>the whole series</b>. Your tests pass either way.</span></div>
        </li>
      </ul>
    </HoloFigure>
  );
}
