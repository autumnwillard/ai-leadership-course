import type { ReactNode } from "react";
import { HoloFigure, type Tone } from "./holo";
import { HoloGlyph, HoloIcon } from "./icons";
import { HoloSteps } from "./steps";
import "./p5.css";

/** A glowing straight line. (An SVG filter can't blur one: its box has no height.) */
function Beam({ d }: { d: string }) {
  return (
    <>
      <path className="hz-l" d={d} style={{ strokeWidth: 7, opacity: 0.22 }} />
      <path className="hz-l" d={d} />
    </>
  );
}

/* ---------- P5.1 */

const JOBS = ["Plan", "Prepare", "Do it", "Check"];
const RUNGS = [
  { name: "Suggest", text: "It says what to do and where. The customer does it.", by: "appp" },
  { name: "Draft for approval", text: "It prepares the change. The customer presses the button.", by: "aapp" },
  { name: "Act with undo", text: "It makes the change and says so. The customer can reverse it.", by: "aaap" },
  { name: "Act and report", text: "It does it and tells them after, or just answers. They check if they care to.", by: "aaa-" },
];

/** Four levels of autonomy as a relay: each rung leaves the customer less to do. */
export function AutonomyRungs() {
  return (
    <HoloFigure title="At each level, the customer does less">
      <p className="hz-p5-key" aria-hidden="true">
        <span data-tone="violet"><HoloIcon name="agent" /> assistant</span>
        <span data-tone="cyan"><HoloIcon name="person" /> customer</span>
      </p>
      <ol className="hz-p5-rungs">
        {RUNGS.map((r) => (
          <li key={r.name}>
            <p>
              <b>{r.name}</b>
              {r.text}
            </p>
            <div className="hz-p5-relay" aria-hidden="true">
              {[...r.by].map((w, i) => (
                <span key={i} data-tone={w === "a" ? "violet" : "cyan"} className={w === "-" ? "is-none" : ""}>
                  <HoloIcon name={w === "a" ? "agent" : "person"} />
                  {JOBS[i]}{w === "-" && "?"}
                </span>
              ))}
            </div>
          </li>
        ))}
      </ol>
    </HoloFigure>
  );
}

/** An instruction is a sign you can walk past; a missing tool is a wall. */
export function SignOrWall() {
  return (
    <HoloFigure title="An instruction is a sign. A missing tool is a wall.">
      <div className="hz-row hz-p5-walls">
        <div data-tone="amber">
          <svg viewBox="0 0 290 150" role="img" aria-label="The assistant's message goes straight under a sign saying don't send, and reaches the clients.">
            <g data-tone="violet"><HoloGlyph name="agent" x={36} y={92} size={52} /></g>
            <path className="hz-q" d="M108 24v14M182 24v14M96 24h98" />
            <rect className="hz-b" x="92" y="38" width="106" height="32" rx="2" />
            <text className="hz-t is-k" x="145" y="59" textAnchor="middle">Don&apos;t send</text>
            <g data-tone="red">
              <Beam d="M68 96H222" />
              <path className="hz-run amb" d="M68 96H222" />
              <path className="hz-l" d="M214 89l9 7-9 7" />
              <HoloGlyph name="people" x={256} y={92} size={50} />
            </g>
            <text className="hz-t is-q" x="145" y="120" textAnchor="middle">one bad turn</text>
          </svg>
          <p><b>It&apos;s been told not to.</b> The send tool is still there, so one bad turn can use it.</p>
        </div>
        <div data-tone="teal">
          <svg viewBox="0 0 290 150" role="img" aria-label="The assistant can only save a draft. A wall stands between the draft and the clients, and only the customer's click opens it.">
            <g data-tone="violet"><HoloGlyph name="agent" x={30} y={92} size={46} /></g>
            <g data-tone="cyan">
              <path className="hz-l" d="M58 96H78M72 90l7 6-7 6" />
              <HoloGlyph name="note" x={104} y={92} size={42} />
            </g>
            <text className="hz-t is-q" x="104" y="136" textAnchor="middle">draft</text>
            <path className="hz-b hz-g" d="M142 14h22v122h-22z" />
            <path className="hz-l" d="M142 34h22M142 54h22M142 114h22M153 14v20M153 34v20M153 114v22" opacity="0.6" />
            <circle className="hz-b" cx="153" cy="84" r="18" />
            <circle cx="153" cy="84" r="8" fill="var(--t)" className="hz-g" />
            <path className="hz-q" d="M174 96H222" strokeDasharray="4 5" />
            <g data-tone="azure" opacity="0.75"><HoloGlyph name="people" x={256} y={92} size={46} /></g>
            <text className="hz-t is-k" x="174" y="62">their click</text>
          </svg>
          <p><b>It has no way to send.</b> It can save a draft. Only the customer&apos;s click gets it through.</p>
        </div>
      </div>
    </HoloFigure>
  );
}

/* ---------- P5.2 */

function PassLine({ word, sam, marcus, tone, label, children }: { word: string; sam: number; marcus: number; tone: Tone; label: string; children: ReactNode }) {
  const at = (n: number) => 14 + n * 31.2; // the gap before sheet n
  const same = sam === marcus;
  return (
    <div className="hz-p5-line" data-tone={tone}>
      <p><b>{word}</b></p>
      <svg viewBox="0 0 340 128" role="img" aria-label={label}>
        {!same && <rect x={at(sam)} y="34" width={at(marcus) - at(sam)} height="62" fill="var(--t)" opacity="0.13" />}
        {Array.from({ length: 10 }, (_, i) => {
          const split = i >= sam && i < marcus;
          return (
            <g key={i} data-tone={split ? "amber" : i < sam ? "red" : "teal"} transform={`translate(${at(i) + 6.6} 52)`}>
              <path className="hz-b" d="M0 0h13l5 5v22H0z" />
              <path className="hz-l" d={split ? "M6 11c0-5 7-5 7-1 0 3-4 3-4 6M9 20v1" : i < sam ? "M5 10l8 9M13 10l-8 9" : "M4 15l4 4 7-9"} />
            </g>
          );
        })}
        {(same ? [[sam, "Sam and Marcus"]] : [[sam, "Sam"], [marcus, "Marcus"]]).map(([n, who]) => (
          <g key={who} data-tone="cyan">
            <Beam d={`M${at(+n)} 26V100`} />
            <text className="hz-t is-k" x={at(+n)} y="18" textAnchor="middle">{who}</text>
          </g>
        ))}
        <text className="hz-t is-q" x="14" y="121">worse</text>
        <text className="hz-t is-q" x="326" y="121" textAnchor="end">better</text>
      </svg>
      <p>{children}</p>
    </div>
  );
}

/** Where two graders draw the pass line, with a vague word and with a checkable rule. */
export function TwoPassLines() {
  return (
    <HoloFigure title="A vague word puts the pass line in two places">
      <PassLine word="“Is helpful”" sam={3} marcus={7} tone="amber" label="Ten answers from worse to better. Sam's pass line and Marcus's pass line are far apart, with four answers between them.">
        They agree at the ends and split on the four in the middle.
      </PassLine>
      <PassLine word="“Answers the question asked, not a nearby one”" sam={5} marcus={5} tone="teal" label="The same ten answers. Sam and Marcus now draw the pass line in the same place.">
        They draw the line in the same place, so there&apos;s nothing to argue about.
      </PassLine>
    </HoloFigure>
  );
}

const GATES: { name: string; sub: string; icon: "code" | "person"; tone: Tone; checks: string[] }[] = [
  { name: "Code", sub: "free, and the same every time", icon: "code", tone: "teal", checks: ["The linked help article exists", "Every setting name is on the product's list", "Under 120 words", "No email addresses or phone numbers"] },
  { name: "Judgment", sub: "a person, or a model you've tested", icon: "person", tone: "cyan", checks: ["It answers the question asked", "The steps suit this customer's plan and calendar", "Saying “I don't know” was the right call"] },
];

/** Answers go through the code checks first; only the survivors need judgment. */
export function TwoGates() {
  return (
    <HoloFigure title="Let code go first, so judgment gets fewer answers to read" caption="For code to find setting names, answers have to mark them somehow, for example as links.">
      <div className="hz-p5-gates">
        <Sheets n={6} label="Every answer" tone="azure" />
        {GATES.map((g, i) => (
          <div key={g.name} className="hz-p5-gate" data-tone={g.tone}>
            <div className="hz-card">
              <p className="hz-p5-gate-h">
                <HoloIcon name={g.icon} />
                <span><b>{g.name}</b><small>{g.sub}</small></span>
              </p>
              <ul>{g.checks.map((c) => <li key={c}>{c}</li>)}</ul>
              <p className="hz-p5-out" data-tone="red"><span aria-hidden="true"><i /><i /></span>Failures stop here</p>
            </div>
            <Sheets n={i ? 2 : 4} label={i ? "Pass" : "Still in"} tone={i ? "teal" : "azure"} />
          </div>
        ))}
      </div>
    </HoloFigure>
  );
}

function Sheets({ n, label, tone }: { n: number; label: string; tone: Tone }) {
  return (
    <div className="hz-p5-sheets" data-tone={tone}>
      <span aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} />)}</span>
      {label}
    </div>
  );
}

/* ---------- P5.3 */

const Ids = ({ ids }: { ids: string[] }) => <span className="hz-p5-ids">{ids.map((i) => <i key={i}>{i}</i>)}</span>;

/** The three piles placed by how often they happen and how much harm they do. */
export function HarmMap() {
  return (
    <HoloFigure title="Harm decides what can't wait. Count orders the rest.">
      <div className="hz-p5-map">
        <span className="hz-p5-y">More harm</span>
        <div className="is-stop" data-tone="red">
          <Ids ids={["a10"]} />
          <p><b>Severe, even once: stop it now</b>The assistant could stop answering cancellation questions and link to the article.</p>
        </div>
        <div className="is-cause" data-tone="amber">
          <Ids ids={["a1", "a3", "a4"]} />
          <p><b>Frequent and moderate: fix the cause</b>Pass the plan and calendar type into every question.</p>
        </div>
        <div className="is-cheap" data-tone="azure">
          <Ids ids={["a7", "a9"]} />
          <p><b>Frequent and mild: fix when cheap</b>Check setting names with code.</p>
        </div>
        <div className="is-note" data-tone="azure">
          <p><b>Rare and mild</b>Note it and move on.</p>
        </div>
        <span className="hz-p5-xl">More often</span>
      </div>
    </HoloFigure>
  );
}

/* ---------- P5.4 */

function Marks({ fails, passes }: { fails: string; passes: string }) {
  const cell = (c: string, i: number) => (
    <i key={i} data-tone={c === "x" ? "teal" : c === "!" ? "red" : "azure"} className={c === "!" ? "is-miss" : ""}>
      {c === "x" ? "✕" : "✓"}
    </i>
  );
  return (
    <div className="hz-p5-marks" aria-hidden="true">
      <span>{[...fails].map(cell)}</span>
      <span>{[...passes].map(cell)}</span>
    </div>
  );
}

/** Three sets of labels for the same 20 answers: yours, a grader's, and one that passes everything. */
export function MissedFailures() {
  const passes = "vvvvvvvvvvvvvv";
  return (
    <HoloFigure title="High agreement can hide most of the failures">
      <div className="hz-p5-graders">
        <p className="hz-p5-cols" aria-hidden="true"><span>6 you failed</span><span>14 you passed</span></p>
        <div>
          <p><b>Your labels</b> 6 fail, 14 pass</p>
          <Marks fails="xxxxxx" passes={passes} />
        </div>
        <div>
          <p><b>AI grader</b> Agrees on 16 of 20: <b className="is-n">80%</b>. <em data-tone="red">Misses 4 of the 6 failures.</em></p>
          <Marks fails="xx!!!!" passes={passes} />
        </div>
        <div>
          <p><b>One that passes everything</b> Agrees on 14 of 20: <b className="is-n">70%</b>. <em data-tone="red">Misses all 6.</em></p>
          <Marks fails="!!!!!!" passes={passes} />
        </div>
      </div>
    </HoloFigure>
  );
}

/** Tuning the grader is a lap you can repeat; the way out is cases it hasn't seen. */
export function TuneThenTest() {
  const node = (x: number, y: number, icon: Parameters<typeof HoloGlyph>[0]["name"], label: string, tone: Tone, on: string) => (
    <g data-tone={tone} data-on={on}>
      <circle className="hz-b hz-g" cx={x} cy={y} r="29" />
      <HoloGlyph name={icon} x={x} y={y} size={36} />
      <text className="hz-t is-k" x={x} y={y + 47} textAnchor="middle">{label}</text>
    </g>
  );
  return (
    <HoloSteps
      title="Going round again fits these 20 better. New cases tell you if it's real."
      steps={[
        { label: "You label", text: "Mark all 20 answers pass or fail yourself, before the grader runs." },
        { label: "It labels", text: "The grader marks the same 20. It can't see your labels." },
        { label: "Compare", text: "Count the failures it missed, then the good answers it failed." },
        { label: "Tighten one rule", text: "Rewrite the rule behind most of the misses and go round again. The score will rise, partly because you're writing rules for these exact cases." },
        { label: "Try new cases", text: "Test it on answers you haven't tuned on. If the score holds up here too, the grader really improved." },
      ]}
    >
      <svg viewBox="0 0 372 236" className="hz-p5-tune" aria-hidden="true">
        <g data-tone="azure" data-on="1 2"><path className="hz-l" d="M74 62H100M94 56l7 6-7 6" /></g>
        <g data-tone="cyan">
          <g data-on="2 3 4"><path className="hz-l" d="M168 62H198M191 56l7 6-7 6" /></g>
          <g data-on="4"><path className="hz-l hz-g" d="M232 120V176H217M224 170l-7 6 7 6" /><path className="hz-l hz-g" d="M152 176H136V121M129 128l7-8 7 8" /></g>
        </g>
        <g data-tone="teal" data-on="5"><path className="hz-l hz-g" d="M266 62H298M291 56l7 6-7 6" /></g>
        {node(40, 62, "person", "You label", "azure", "1")}
        {node(136, 62, "agent", "It labels", "violet", "2 4")}
        {node(232, 62, "search", "Compare", "cyan", "3 4")}
        {node(184, 176, "note", "Tighten", "amber", "4")}
        {node(332, 62, "flag", "New cases", "teal", "5")}
      </svg>
    </HoloSteps>
  );
}

/* ---------- P5.5 */

/** Six turns of one conversation: each sends every earlier turn again. */
export function GrowingTurns() {
  return (
    <HoloFigure title="Every follow-up pays for the whole conversation again" caption="Invented numbers. Each block is two cents.">
      <p className="hz-p5-key">
        <span data-tone="cyan"><i className="hz-p5-block" /> the new question and answer</span>
        <span data-tone="amber"><i className="hz-p5-block is-old" /> earlier turns, sent again</span>
      </p>
      <ol className="hz-p5-turns">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} aria-label={`Turn ${i + 1}: $0.${String(4 + i * 2).padStart(2, "0")}`}>
            <b>$0.{String(4 + i * 2).padStart(2, "0")}</b>
            {Array.from({ length: i }, (_, k) => <i key={k} data-tone="amber" className="hz-p5-block is-old" aria-hidden="true" />)}
            <i data-tone="cyan" className="hz-p5-block" aria-hidden="true" />
            <i data-tone="cyan" className="hz-p5-block" aria-hidden="true" />
            <small aria-hidden="true">{i ? i + 1 : "Turn 1"}</small>
          </li>
        ))}
      </ol>
      <p className="hz-p5-total">Six turns: <b>$0.54</b></p>
    </HoloFigure>
  );
}

const ACCOUNTS: { name: string; n: number; use: string; bill: number; left: string; tone: Tone }[] = [
  { name: "150 light accounts", n: 150, use: "5 seats, 20 questions each", bill: 750, left: "Each leaves you $35", tone: "azure" },
  { name: "40 regular accounts", n: 40, use: "10 seats, 60 questions each", bill: 1440, left: "Each leaves you $44", tone: "cyan" },
  { name: "10 heavy accounts", n: 10, use: "5 seats, 150 questions each", bill: 750, left: "Each loses you $35", tone: "red" },
];

/** 200 accounts as dots, and the AI bill they share. */
export function HeavyFew() {
  return (
    <HoloFigure title="10 accounts out of 200 run up a quarter of the bill" caption="One month, invented numbers. A seat brings in $12 and costs $4 to serve before AI, so it leaves $8.">
      <ul className="hz-p5-accounts">
        {ACCOUNTS.map((a) => (
          <li key={a.name} data-tone={a.tone}>
            <p><b>{a.name}</b>{a.use}<strong>{a.left}</strong></p>
            <span aria-hidden="true">{Array.from({ length: a.n }, (_, i) => <i key={i} />)}</span>
          </li>
        ))}
      </ul>
      <p className="hz-p5-bill-h">The AI bill: <b>$2,940</b></p>
      <ul className="hz-p5-bill">
        {ACCOUNTS.map((a) => (
          <li key={a.name} data-tone={a.tone} style={{ flexGrow: a.bill }}>
            {a.name.split(" ")[1]}
            <b>${a.bill.toLocaleString("en-US")}</b>
          </li>
        ))}
      </ul>
    </HoloFigure>
  );
}

/* ---------- P5.6 */

const BETA = [
  { type: "General how-to", passed: 57, of: 60, severe: 0, worst: "Skipped a step." },
  { type: "Suggested setting changes", passed: 18, of: 20, severe: 0, worst: "Suggested the wrong setting. The customer declined." },
  { type: "Depends on plan or calendar", passed: 30, of: 40, severe: 2, worst: "Said an Outlook sync bug was fixed for customers on Exchange 2016, an older Microsoft calendar server. It isn't." },
  { type: "Cancel, message or data", passed: 7, of: 10, severe: 1, worst: "Said clients wouldn't be notified about cancelled appointments. They are, at once." },
];

/** The beta's pass rates by question type against the 90% bar. */
export function BetaBars() {
  return (
    <HoloFigure title="86% overall, and no question type looks like the average" caption="130 answers reviewed, 112 passed.">
      <p className="hz-p5-axis" aria-hidden="true"><span >The bar: 90%</span></p>
      <ul className="hz-p5-beta">
        {BETA.map((b) => {
          const pct = Math.round((b.passed / b.of) * 100);
          return (
            <li key={b.type} data-tone={pct >= 90 ? "teal" : "red"}>
              <p className="hz-p5-beta-h">
                <b>{b.type}</b>
                <span>{b.passed} of {b.of} passed</span>
              </p>
              <div className="hz-p5-track">
                <div aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
                <span>{pct}%</span>
              </div>
              <p className="hz-p5-worst">
                {b.severe > 0 && <strong><HoloIcon name="warning" />{b.severe} severe</strong>}
                <span><small>Worst: </small>{b.worst}</span>
              </p>
            </li>
          );
        })}
      </ul>
    </HoloFigure>
  );
}

/** The router sends each kind of question to the assistant or to a person, before the assistant can answer. */
export function RouterSplit() {
  return (
    <HoloFigure title="Send the risky questions elsewhere, before the assistant can answer">
      <div className="hz-p5-router">
        <div className="hz-p5-in">
          <p data-tone="azure"><HoloIcon name="speech" />Question</p>
          <div className="is-router" data-tone="cyan"><p><b>Router</b>What kind is it?</p><i /></div>
        </div>
        <ul>
          <li data-tone="teal">
            <div className="hz-card"><HoloIcon name="agent" /><p><b>The assistant answers</b>How-tos and suggested setting changes</p></div>
          </li>
          <li data-tone="amber" className="is-leak">
            <div><p><b>If the router gets it wrong</b>A cancellation question mistaken for a how-to goes to the assistant, and the failure is back.</p></div>
          </li>
          <li data-tone="cyan">
            <div className="hz-card"><HoloIcon name="person" /><p><b>The help article and a person</b>Plan, calendar, cancellation, messaging and data questions</p></div>
          </li>
        </ul>
      </div>
    </HoloFigure>
  );
}
