import type { ReactNode } from "react";
import { HoloFigure, type Tone } from "./holo";
import { HoloGlyph, HoloIcon } from "./icons";
import { likelyRange } from "./p5-model";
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
  { name: "Suggest", text: "It explains how to change the reminder time. The customer does it.", by: "appp" },
  { name: "Draft for approval", text: "It fills in the new time. Nothing changes until the customer presses the button.", by: "aapp" },
  { name: "Act with undo", text: "It changes the time and says so. The customer looks, and can switch it back.", by: "aaap" },
  { name: "Act and report", text: "It changes the time and tells the customer afterwards. Nobody has to check.", by: "aaa-" },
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

/** An instruction drawn as a sign you can pass; a missing tool drawn as a wall. */
export function SignOrWall() {
  return (
    <HoloFigure title="Told not to send, or not able to send">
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
            <text className="hz-t is-q" x="145" y="120" textAnchor="middle">one mistake</text>
          </svg>
          <p><b>It&apos;s been told not to.</b> It still has a tool that sends messages, so one mistake is enough.</p>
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
          <p><b>It has no way to send.</b> It can only save a draft. The customer has to click to send it.</p>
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
    <HoloFigure title="With a vague rule, two people pass different answers">
      <PassLine word="“Is helpful”" sam={3} marcus={7} tone="amber" label="Ten answers from worse to better. Sam's pass line and Marcus's pass line are far apart, with four answers between them.">
        Sam and Marcus mark the same ten answers. They agree on the worst and the best, but Marcus fails four that Sam passes.
      </PassLine>
      <PassLine word="“Answers the question asked, not a nearby one”" sam={5} marcus={5} tone="teal" label="The same ten answers. Sam and Marcus now draw the pass line in the same place.">
        Now they know what to look for, so they pass and fail the same ones.
      </PassLine>
    </HoloFigure>
  );
}

const GATES: { name: string; sub: string; icon: "code" | "person"; tone: Tone; checks: string[] }[] = [
  { name: "Code", sub: "almost free, and the same every time", icon: "code", tone: "teal", checks: ["The linked help article exists", "Every setting name is on the product's list", "Under 120 words", "No email addresses or phone numbers"] },
  { name: "Judgment", sub: "a person, or a model you've tested", icon: "person", tone: "cyan", checks: ["It answers the question asked", "The steps suit this customer's plan and calendar", "Saying “I don't know” was the right call"] },
];

/** Answers go through the code checks first; only the survivors need judgment. */
export function TwoGates() {
  return (
    <HoloFigure title="Code goes first, so there are fewer answers to read" caption="A program can only check setting names if it can find them, so have the assistant write each one as a link.">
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
    <HoloFigure title="Fix the most harmful mistake first, then the most common">
      <div className="hz-p5-map">
        <span className="hz-p5-y">More harm</span>
        <div className="is-stop" data-tone="red">
          <Ids ids={["a10"]} />
          <p><b>Serious, even once: stop it now</b>Send questions about cancelling to the help article instead.</p>
        </div>
        <div className="is-cause" data-tone="amber">
          <Ids ids={["a1", "a3", "a4"]} />
          <p><b>Common, some harm: do this next</b>Tell the assistant the customer&apos;s plan and calendar.</p>
        </div>
        <div className="is-cheap" data-tone="azure">
          <Ids ids={["a7", "a9"]} />
          <p><b>Common, little harm: do it if it&apos;s easy</b>Check setting names with code.</p>
        </div>
        <div className="is-note" data-tone="azure">
          <p><b>Rare, little harm</b>Write it down and move on.</p>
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

/** Three sets of marks for the same 20 answers: Raj's, a grader's, and one that passes everything. */
export function MissedFailures() {
  const passes = "vvvvvvvvvvvvvv";
  return (
    <HoloFigure title="The grader agreed 80% of the time and missed most of the bad answers">
      <div className="hz-p5-graders">
        <p className="hz-p5-cols" aria-hidden="true"><span>6 Raj failed</span><span>14 Raj passed</span></p>
        <div>
          <p><b>Raj&apos;s marks</b> 6 fail, 14 pass</p>
          <Marks fails="xxxxxx" passes={passes} />
        </div>
        <div>
          <p><b>The AI grader</b> Agrees with Raj on 16 of 20: <b className="is-n">80%</b>. <em data-tone="red">Misses 4 of the 6 failures.</em></p>
          <Marks fails="xx!!!!" passes={passes} />
        </div>
        <div>
          <p><b>A grader that passes everything</b> Agrees with Raj on 14 of 20: <b className="is-n">70%</b>. <em data-tone="red">Misses all 6.</em></p>
          <Marks fails="!!!!!!" passes={passes} />
        </div>
      </div>
    </HoloFigure>
  );
}

/* ---------- P5.5 */

/** Six questions in one conversation: each sends every earlier one again. */
export function GrowingTurns() {
  return (
    <HoloFigure title="Each follow-up costs more, because the whole conversation is sent again" caption="One conversation with six questions. Each block is two cents. Invented numbers.">
      <p className="hz-p5-key">
        <span data-tone="cyan"><i className="hz-p5-block" /> the new question and answer</span>
        <span data-tone="amber"><i className="hz-p5-block is-old" /> earlier questions and answers, sent again</span>
      </p>
      <ol className="hz-p5-turns">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} aria-label={`Question ${i + 1}: $0.${String(4 + i * 2).padStart(2, "0")}`}>
            <b>$0.{String(4 + i * 2).padStart(2, "0")}</b>
            {Array.from({ length: i }, (_, k) => <i key={k} data-tone="amber" className="hz-p5-block is-old" aria-hidden="true" />)}
            <i data-tone="cyan" className="hz-p5-block" aria-hidden="true" />
            <i data-tone="cyan" className="hz-p5-block" aria-hidden="true" />
            <small aria-hidden="true">{`Q${i + 1}`}</small>
          </li>
        ))}
      </ol>
      <p className="hz-p5-total">All six questions: <b>$0.54</b></p>
    </HoloFigure>
  );
}

/** The totals must match content/data/larkspur.yaml (lib/larkspur.test.ts). `left` is dollars a month for one account. */
export const ACCOUNTS: { kind: string; n: number; seats: number; asks: number; bill: number; left: number; tone: Tone }[] = [
  { kind: "light", n: 1500, seats: 5, asks: 20, bill: 7500, left: 35, tone: "azure" },
  { kind: "regular", n: 400, seats: 10, asks: 60, bill: 14400, left: 44, tone: "cyan" },
  { kind: "heavy", n: 100, seats: 5, asks: 150, bill: 7500, left: -35, tone: "red" },
];
const PER_DOT = 10;
const num = (n: number) => n.toLocaleString("en-US");

/** 2,000 accounts as dots, ten to a dot, and the AI bill they share. */
export function HeavyFew() {
  return (
    <HoloFigure title="100 of the 2,000 accounts cause a quarter of the AI bill" caption="Each dot is 10 accounts. An estimate for one month, with invented numbers. It counts every seat at $12, with $4 of other costs, which leaves $8 to pay for AI.">
      <ul className="hz-p5-accounts">
        {ACCOUNTS.map((a) => (
          <li key={a.kind} data-tone={a.tone}>
            <p><b>{num(a.n)} {a.kind} accounts</b>{a.seats} seats, {a.asks} questions a person<strong>You {a.left < 0 ? "lose" : "keep"} ${Math.abs(a.left)} on each</strong></p>
            <span aria-hidden="true">{Array.from({ length: a.n / PER_DOT }, (_, i) => <i key={i} />)}</span>
          </li>
        ))}
      </ul>
      <p className="hz-p5-bill-h">The AI bill: <b>${num(ACCOUNTS.reduce((sum, a) => sum + a.bill, 0))}</b></p>
      <ul className="hz-p5-bill">
        {ACCOUNTS.map((a) => (
          <li key={a.kind} data-tone={a.tone} style={{ flexGrow: a.bill }}>
            {a.kind}
            <b>${num(a.bill)}</b>
          </li>
        ))}
      </ul>
    </HoloFigure>
  );
}

/* ---------- P5.6 */

const BETA = [
  { type: "How-to questions", passed: 57, of: 60, severe: 0, worst: "Left out a step." },
  { type: "Suggested setting changes", passed: 18, of: 20, severe: 0, worst: "Suggested the wrong setting. The customer declined." },
  { type: "Depends on plan or calendar", passed: 30, of: 40, severe: 2, worst: "Said an Outlook sync bug was fixed for customers on Exchange 2016, an older Microsoft calendar server. It isn't, so staff could miss an appointment." },
  { type: "Cancelling, messaging clients or exporting data", passed: 7, of: 10, severe: 1, worst: "Said clients wouldn't be told about cancelled appointments. They are, at once." },
];

/** The beta's pass rates by question type against the 90% bar, each with its likely range. */
export function BetaBars() {
  return (
    <HoloFigure title="Two types of question reached 90%, but one was only tested 20 times" caption="The white line shows where the real pass rate is likely to be. Overall, 112 of 130 answers passed. That's 86%. Invented numbers.">
      <p className="hz-p5-axis" aria-hidden="true"><span >Needed: 90%</span></p>
      <ul className="hz-p5-beta">
        {BETA.map((b) => {
          const pct = Math.round((b.passed / b.of) * 100);
          const [lo, hi] = likelyRange(b.passed, b.of);
          return (
            <li key={b.type} data-tone={pct >= 90 ? "teal" : "red"}>
              <p className="hz-p5-beta-h">
                <b>{b.type}</b>
                <span>{b.passed} of {b.of} passed</span>
              </p>
              <div className="hz-p5-track">
                <div aria-hidden="true"><i style={{ width: `${pct}%` }} /><b style={{ left: `${lo}%`, width: `${hi - lo}%` }} /></div>
                <span>{pct}%</span>
              </div>
              <p className="hz-p5-likely">Likely between {lo}% and {hi}%</p>
              <p className="hz-p5-worst">
                {b.severe > 0 && <strong><HoloIcon name="warning" />{b.severe} severe</strong>}
                <span><small>Worst answer: </small>{b.worst}</span>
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
    <HoloFigure title="The router keeps risky questions away from the assistant">
      <div className="hz-p5-router">
        <div className="hz-p5-in">
          <p data-tone="azure"><HoloIcon name="speech" />Question</p>
          <div className="is-router" data-tone="cyan"><p><b>Router</b>Which type is it?</p><i /></div>
        </div>
        <ul>
          <li data-tone="teal">
            <div className="hz-card"><HoloIcon name="agent" /><p><b>The assistant answers</b>How-tos, for more customers at each stage. Setting suggestions, for a small group, and a person reads every one.</p></div>
          </li>
          <li data-tone="amber" className="is-leak">
            <div><p><b>If the router gets it wrong</b>A question about cancelling gets sorted as a how-to, and the assistant answers it after all.</p></div>
          </li>
          <li data-tone="cyan">
            <div className="hz-card"><HoloIcon name="person" /><p><b>A help article and a person</b>Questions that depend on plan or calendar, and anything about cancelling, messaging clients or exporting data</p></div>
          </li>
        </ul>
      </div>
    </HoloFigure>
  );
}

/* ---------- P5.7 */

const FELL: { n: number; who: string; tone: Tone; gap?: { n: number; why: string } }[] = [
  { n: 900, who: "Before launch, in either half", tone: "azure" },
  { n: 840, who: "Now, without the assistant", tone: "azure", gap: { n: 60, why: "fewer anyway" } },
  { n: 768, who: "Now, with the assistant", tone: "cyan", gap: { n: 72, why: "fewer because of the assistant" } },
];

/** How-to tickets from 1,000 customers: some of the fall would have happened without the assistant. The scale starts at 600. */
export function FellAnyway() {
  const at = (n: number) => `${((n - 600) / 300) * 100}%`;
  return (
    <HoloFigure title="Of the 132 tickets that went away, 60 would have gone anyway" caption="How-to tickets from 1,000 customers in four weeks. To make the differences easier to see, the bars start at 600. Invented numbers.">
      <ul className="hz-p5-fell">
        {FELL.map((f) => (
          <li key={f.n} data-tone={f.tone}>
            <p><b>{f.n}</b> {f.who}</p>
            <div aria-hidden="true"><i style={{ width: at(f.n) }} />{f.gap && <s style={{ left: at(f.n), width: `${(f.gap.n / 300) * 100}%` }} />}</div>
            {f.gap && <p className="hz-p5-gap" data-tone={f.tone === "cyan" ? "teal" : "amber"}><b>{f.gap.n}</b> {f.gap.why}</p>}
          </li>
        ))}
      </ul>
    </HoloFigure>
  );
}
