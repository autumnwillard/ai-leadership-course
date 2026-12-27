import type { ReactNode } from "react";
import { HoloFigure, Projector } from "./holo";
import { HoloGlyph } from "./icons";
import { HoloSteps } from "./steps";
import "./p12.css";

/** A small sheet of paper, centred on (x, y). */
function Sheet({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path className="hz-p12-sheet" d="M-9-12H4l5 5v19H-9z" />
      <path className="hz-l" d="M-5-2H5M-5 3H5M-5 8H1" strokeWidth="1" />
    </g>
  );
}

const T = ({ x, y, k, children, a = "middle" }: { x: number; y: number; k?: "k" | "q"; a?: "start" | "middle" | "end"; children: ReactNode }) => (
  <text x={x} y={y} textAnchor={a} className={`hz-t ${k ? `is-${k}` : ""}`}>
    {children}
  </text>
);

/* ---------- P1.1 */

const PILE = [[90, 70], [120, 68], [150, 71], [180, 69], [94, 105], [124, 103], [154, 106], [184, 104], [90, 140], [120, 138], [150, 141], [181, 139], [95, 174], [125, 173], [155, 175], [184, 173]];

export function BottleneckMoves() {
  return (
    <HoloSteps
      title="Making got fast. Deciding didn't."
      steps={[
        { label: "Before", text: "Making was the slow part. A draft came along, you read it, and you had time to think before the next one." },
        { label: "Making gets cheap", text: "Drafts, prototypes, small code changes and a first pass over 200 tickets all come much faster now." },
        { label: "The pile moves to you", text: "Somebody still has to choose, judge and review. That goes at the same speed it always did, so the work queues up there." },
      ]}
    >
      <svg viewBox="0 20 340 214" style={{ maxWidth: 540 }} role="img" aria-label="A pipe runs from making, through you, to customers. Before AI it's narrow all the way along and one draft moves through. With AI the making end is several times wider and fills with drafts, but the part where you choose, judge and review is as narrow as before.">
        <g data-tone="azure">
          <HoloGlyph name="tools" x={36} y={122} size={42} />
          <T x={36} y={164}>Making</T>
        </g>
        {/* before: one narrow pipe */}
        <g data-on="1" data-hide="" data-tone="azure">
          <path className="hz-l" d="M72 100H224M72 144H224" />
          <Sheet x={136} y={122} />
        </g>
        {/* after: a wide pipe into the same neck */}
        <g data-on="2 3" data-hide="" data-tone="azure">
          <path className="hz-p12-haze" d="M72 48H194L224 100V144L194 196H72Z" />
          <path className="hz-l hz-g" d="M72 48H194L224 100M72 196H194L224 144" />
          <g data-on="2" data-hide="">{[[98, 84], [126, 158], [146, 104], [176, 140]].map(([x, y]) => <Sheet key={x} x={x} y={y} s={1.15} />)}</g>
        </g>
        <g data-on="3" data-hide="" data-tone="amber">
          <path className="hz-p12-haze" d="M72 48H194L224 100V144L194 196H72Z" />
          {PILE.map(([x, y]) => <Sheet key={`${x}-${y}`} x={x} y={y} s={1.15} />)}
          <T x={134} y={222} k="k">Waiting for you</T>
        </g>
        {/* the neck never changes */}
        <g data-tone="cyan">
          <path className="hz-l hz-g" d="M224 100H290M224 144H290" />
          <path className="hz-run amb" d="M228 122H286" opacity="0.6" />
          <HoloGlyph name="person" x={257} y={72} size={40} />
          <T x={257} y={42} k="k">You</T>
          <T x={257} y={168}>Choose</T>
          <T x={257} y={187}>Judge</T>
          <T x={257} y={206}>Review</T>
        </g>
        <g data-tone="teal">
          <path className="hz-l" d="M292 122h12M299 116l7 6-7 6" />
          <Sheet x={322} y={122} />
        </g>
      </svg>
    </HoloSteps>
  );
}

export function WeekShift() {
  const u = 20;
  const x0 = 10;
  return (
    <HoloFigure title="Same 16 hours, moved to the scarce work" caption="Customers, choosing and trying builds are blocks A, G and H. Documents and scanning are B to E.">
      <svg viewBox="0 0 340 262" style={{ maxWidth: 540 }} role="img" aria-label="Last week: 11.5 hours on documents and scanning, 1 hour in the status meeting, 3.5 hours on customers, choosing and trying builds. Reworked: 5 hours on documents and scanning, and 11 hours on customers, choosing and trying builds. 7.5 hours moved.">
        <T x={x0} y={18} a="start" k="q">Last week</T>
        <g data-tone="azure">
          <rect className="hz-p12-fill" x={x0} y={28} width={11.5 * u} height={50} />
          <T x={x0 + 115} y={49}>Documents, scanning</T>
          <text x={x0 + 115} y={69} textAnchor="middle" className="hz-t is-k">11.5 h</text>
        </g>
        <g data-tone="amber">
          <rect className="hz-p12-fill" x={x0 + 230} y={28} width={u} height={50} />
          <path className="hz-l" d={`M${x0 + 240} 28V18H262`} />
          <T x={266} y={18} a="start">Meeting</T>
        </g>
        <g data-tone="cyan">
          <rect className="hz-p12-fill" x={x0 + 250} y={28} width={3.5 * u} height={50} />
          <text x={x0 + 285} y={59} textAnchor="middle" className="hz-t is-k">3.5 h</text>
          {/* what moved */}
          <rect className="hz-p12-haze" x={x0 + 100} y={80} width={150} height={78} />
          {[125, 155, 185, 215, 245].map((x) => <path key={x} className="hz-run amb" d={`M${x} 82V150`} opacity="0.7" />)}
          <rect x={121} y={104} width={128} height={28} fill="var(--void)" stroke="var(--t)" />
          <T x={185} y={123} k="k">7.5 hours freed</T>
          <rect className="hz-p12-fill hz-g" x={x0 + 100} y={160} width={11 * u} height={56} />
          <T x={x0 + 210} y={183}>Customers, choosing,</T>
          <T x={x0 + 210} y={203}>trying builds</T>
          <text x={x0 + 320} y={238} textAnchor="end" className="hz-p12-num">11 h</text>
        </g>
        <g data-tone="azure">
          <rect className="hz-p12-fill" x={x0} y={160} width={5 * u} height={56} />
          <T x={x0 + 50} y={183}>Briefing,</T>
          <T x={x0 + 50} y={203}>checking</T>
          <text x={x0} y={238} className="hz-p12-num">5 h</text>
        </g>
        <T x={170} y={256} k="q">Reworked</T>
      </svg>
    </HoloFigure>
  );
}

/* ---------- P1.2 */

export function SplitTheBundle() {
  return (
    <HoloFigure title="Split in two, the wording doesn't have to wait" caption="As one pull request, both changes would be lane 3.">
      <svg viewBox="0 0 340 372" style={{ maxWidth: 480 }} role="img" aria-label="Theo's pull request holds two changes. The wording goes down lane 1, where one engineer reads it and it can go in today. The reminder goes down lane 3, where PMs can't ship changes themselves: Theo writes up the idea and an engineer builds it. Lane 2, for small screen changes that can be switched off, isn't needed.">
        <g data-tone="azure">
          <rect className="hz-b" x={62} y={26} width={216} height={56} />
          <T x={170} y={17} k="k">Theo&apos;s pull request</T>
        </g>
        <g data-tone="teal"><rect className="hz-p12-fill" x={72} y={36} width={92} height={36} /><T x={118} y={59}>Wording</T></g>
        <g data-tone="amber"><rect className="hz-p12-fill" x={176} y={36} width={92} height={36} /><T x={222} y={59}>Reminder</T></g>
        {/* lanes */}
        <path className="hz-q" d="M4 128V276M112 128V276M228 128V276M336 128V276" />
        <path className="hz-q" d="M170 132V270" strokeDasharray="5 7" />
        <g data-tone="teal">
          <path className="hz-l hz-g" d="M118 72V100Q118 108 108 108H68Q58 108 58 118V262" />
          <path className="hz-l" d="M51 256l7 9 7-9" />
          <circle cx={58} cy={204} r={24} fill="var(--void)" stroke="var(--t)" strokeWidth="1.5" />
          <HoloGlyph name="eye" x={58} y={204} size={32} />
          <rect x={30} y={140} width={56} height={22} fill="var(--void)" />
          <T x={58} y={156} k="k">Lane 1</T>
          <HoloGlyph name="send" x={58} y={296} size={34} />
          <T x={58} y={336}>One review,</T>
          <T x={58} y={355}>in today</T>
        </g>
        <rect x={142} y={140} width={56} height={22} fill="var(--void)" />
        <T x={170} y={156} k="q">Lane 2</T>
        <T x={170} y={317} k="q">Not needed</T>
        <T x={170} y={336} k="q">this time</T>
        <g data-tone="amber">
          <path className="hz-l hz-g" d="M222 72V100Q222 108 232 108H272Q282 108 282 118V178" />
          <rect x={254} y={140} width={56} height={22} fill="var(--void)" />
          <T x={282} y={156} k="k">Lane 3</T>
          <path className="hz-l" d="M234 180H330" style={{ strokeWidth: 4 }} />
          <HoloGlyph name="lock" x={282} y={208} size={38} />
          <path className="hz-l" d="M282 234V262M275 256l7 9 7-9" strokeDasharray="4 4" />
          <HoloGlyph name="person" x={282} y={294} size={34} />
          <T x={282} y={336}>An engineer</T>
          <T x={282} y={355}>builds it</T>
        </g>
      </svg>
    </HoloFigure>
  );
}

/* ---------- P1.3 */

export function SourceScale() {
  const block = (x: number, y: number, label: string) => (
    <g key={label}>
      <rect x={x - 60} y={y} width={120} height={27} fill="var(--void)" />
      <rect className="hz-p12-fill" x={x - 60} y={y} width={120} height={27} />
      <T x={x} y={y + 19}>{label}</T>
    </g>
  );
  return (
    <HoloFigure title="Weighing up Torres's article on testing an AI coach" caption="The reasons to trust it weigh more. Still check any advice that would lead you to buy a course or the partner's tool.">
      <svg viewBox="0 0 340 290" style={{ maxWidth: 500 }} role="img" aria-label="A balance scale. The left pan, reasons to trust it, holds three weights: built it, you can try it, says what failed. The right pan, reasons to check, holds two: sells courses, has a tool partner. The scale tips to the left.">
        <Projector cx={170} cy={262} rx={78} />
        <g data-tone="azure">
          <path className="hz-l hz-g" d="M170 48V258M150 260H190" strokeWidth="2.5" />
          <path className="hz-l hz-g" d="M74 60L266 36" strokeWidth="2.5" />
          <circle cx={170} cy={48} r={6} className="hz-b" />
        </g>
        <g data-tone="teal">
          <T x={74} y={42} k="k">Trust</T>
          <path className="hz-l" d="M74 60L10 202M74 60L138 202" opacity="0.55" />
          <path className="hz-l hz-g" d="M4 202H144Q134 222 74 222T4 202Z" />
          {block(74, 116, "Built it")}
          {block(74, 145, "You can try it")}
          {block(74, 174, "Says what failed")}
        </g>
        <g data-tone="amber">
          <T x={266} y={20} k="k">Check</T>
          <path className="hz-l" d="M266 36L202 160M266 36L330 160" opacity="0.55" />
          <path className="hz-l hz-g" d="M196 160H336Q326 180 266 180T196 160Z" />
          {block(266, 103, "Sells courses")}
          {block(266, 132, "Tool partner")}
        </g>
      </svg>
    </HoloFigure>
  );
}

export function TwoQuestions() {
  return (
    <HoloFigure title="What Torres still says, and what changed">
      <div className="hz-p12-tracks">
        <section>
          <h4>Can AI replace talking to customers?</h4>
          <div className="hz-p12-track" data-tone="amber">
            <div className="hz-card">
              <small>June 2024</small>
              <b>No.</b> Interviewing pretend customers gives you “a nice summary of pretend people”.
            </div>
            <span className="hz-p12-link is-same" aria-hidden="true" />
            <div className="hz-card">
              <small>December 2025</small>
              <b>Still no.</b> AI “can’t replace the experience of talking directly to your customers”.
            </div>
          </div>
        </section>
        <section>
          <h4>Can AI help analyze real interviews?</h4>
          <div className="hz-p12-track">
            <div className="hz-card" data-tone="amber">
              <small>Earlier</small>
              <b>Strongly pushed back</b> on the idea.
            </div>
            <span className="hz-p12-link" data-tone="teal" aria-hidden="true" />
            <div className="hz-card" data-tone="teal">
              <small>December 2025</small>
              <b>Yes, if</b> the interviews are strong and you give it the right context.
            </div>
          </div>
        </section>
      </div>
    </HoloFigure>
  );
}

/* ---------- P2.1 */

export function HandoverMap() {
  return (
    <HoloFigure title="Our answer for all eight jobs" caption="This is our judgment. We haven't measured anything, so yours may differ.">
      <div className="hz-p12-map">
        <div className="is-y" aria-hidden="true"><span>Mistakes cost little</span><span>Mistakes cost a lot →</span></div>
        <div className="hz-card is-person" role="group" aria-label="Can't be checked when you need to" data-tone="amber">
          <b>A person does it</b>
          <ul><li>Choosing what to build</li></ul>
        </div>
        <div className="hz-card is-draft" role="group" aria-label="Can be checked, and a mistake costs a lot" data-tone="azure">
          <b>AI drafts</b>
          <ul><li>Customers&apos; emails</li><li>Release notes</li><li>Experiment reports</li><li>Weekly status update</li></ul>
        </div>
        <div className="hz-card is-does" role="group" aria-label="Can be checked, and a mistake costs little" data-tone="teal">
          <b>AI does it, and a person samples</b>
          <ul><li className="is-first">Sorting feedback: start here</li><li>Meeting recaps</li><li>Competitor news</li></ul>
        </div>
        <div className="is-x" aria-hidden="true"><span>Can&apos;t check it</span><span>Can check it →</span></div>
      </div>
    </HoloFigure>
  );
}

/* ---------- P2.2 */

export function FiftyEchoes() {
  return (
    <HoloFigure title="50 answers from one AI, or two from real people">
      <div className="hz-row">
        <div className="hz-p12-panel" data-tone="violet">
          <svg viewBox="0 0 300 250" className="hz-p12-art" role="img" aria-label="Fifty identical ghostly figures, all projected from a single AI model.">
            <Projector cx={150} cy={212} rx={118} beam={204} />
            <g opacity="0.85">
              {Array.from({ length: 50 }, (_, i) => <HoloGlyph key={i} name="person" x={33 + (i % 10) * 26} y={20 + Math.floor(i / 10) * 27} size={22} />)}
            </g>
            <g className="hz-g"><HoloGlyph name="brain" x={150} y={186} size={56} /></g>
          </svg>
          <p><b>50 AI interviews</b>One AI, working from one description. If the answers agree, it&apos;s because they all come from the same place.</p>
        </div>
        <div className="hz-p12-panel" data-tone="teal">
          <svg viewBox="0 0 300 250" className="hz-p12-art" role="img" aria-label="Two front desk managers, each saying something different: the doctors use a paper list, and I like talking to people.">
            <path className="hz-b hz-g" d="M6 14H142V92H84L70 110V92H6Z" />
            <path className="hz-b hz-g" d="M158 14H294V92H230V110L216 92H158Z" />
            <T x={74} y={38}>“The doctors</T><T x={74} y={58}>use a paper</T><T x={74} y={78}>list.”</T>
            <T x={226} y={38}>“I like</T><T x={226} y={58}>talking to</T><T x={226} y={78}>people.”</T>
            <HoloGlyph name="person" x={74} y={164} size={92} />
            <HoloGlyph name="person" x={226} y={164} size={92} />
            <path className="hz-l" d="M14 208H286" />
            <path className="hz-q" d="M26 208V236M274 208V236" />
          </svg>
          <p><b>2 real interviews</b>Two people who work at a front desk. Either one might tell you something you didn&apos;t think to ask about.</p>
        </div>
      </div>
    </HoloFigure>
  );
}

export function TwoReadings() {
  return (
    <HoloFigure title="Where the two lists differ, check the transcript">
      <svg viewBox="0 0 340 330" style={{ maxWidth: 500 }} role="img" aria-label="Two overlapping circles. Only in your notes: a long pause before the word fine. Only in the AI's list: moving two family members' bookings together. In the middle: older clients don't trust the link, which you both noticed. Arrows run from both outer parts down to the transcript.">
        <g data-tone="cyan">
          <circle className="hz-p12-fill hz-g" cx={116} cy={126} r={104} />
          <T x={92} y={15} k="k">Your notes</T>
          <T x={64} y={108}>A long</T><T x={64} y={128}>pause before</T><T x={64} y={148}>“fine”</T>
          <path className="hz-run amb" d="M84 232Q92 278 134 290" /><path className="hz-l" d="M127 282l9 8-11 4" />
        </g>
        <g data-tone="violet">
          <circle className="hz-p12-fill hz-g" cx={224} cy={126} r={104} />
          <T x={250} y={15} k="k">The AI&apos;s list</T>
          <T x={276} y={108}>Moving two</T><T x={276} y={128}>family</T><T x={276} y={148}>bookings</T>
          <path className="hz-run amb" d="M256 232Q248 278 206 290" /><path className="hz-l" d="M213 282l-9 8 11 4" />
        </g>
        <T x={170} y={108}>Older</T><T x={170} y={128}>clients and</T><T x={170} y={148}>the link</T>
        <g data-tone="teal">
          <g className="hz-g"><HoloGlyph name="note" x={170} y={276} size={58} /></g>
          <T x={170} y={324} k="k">Transcript</T>
        </g>
      </svg>
    </HoloFigure>
  );
}

/* ---------- P2.3 */

export function IntakeLoop() {
  return (
    <HoloSteps
      title="What happens each week"
      steps={[
        { label: "Feedback comes in", text: "Start with this week's 24 messages. You've already sorted them by hand, so you know where each one should go." },
        { label: "The agent sorts it", text: "It reads your rules and picks a queue for every message. It also says whether it was sure and gives a short reason. If a customer is asking for the same thing again, it says which message came first." },
        { label: "You compare", text: "A script compares the agent's choices with yours and lists every message where you disagree." },
        { label: "You fix the rules", text: "Many of the disagreements come from something you know but never wrote down. Write it as a rule that will also work next week." },
        { label: "Try it on new messages", text: "Give the agent next week's messages. You didn't have those when you wrote the rules, so they show whether the rules really work." },
      ]}
    >
      <svg viewBox="0 0 340 344" style={{ maxWidth: 470 }} role="img" aria-label="A loop with four stops: feedback comes in, the agent sorts it, you compare its choices with yours, you fix the rules, and then the next week's feedback comes in.">
        <g data-tone="violet" data-on="2"><path className="hz-l hz-g" d="M208 69A104 104 0 0 1 267 128" /><path className="hz-l" d="M257 121l11 9 3-14" /></g>
        <g data-tone="cyan" data-on="3"><path className="hz-l hz-g" d="M267 204A104 104 0 0 1 208 263" /><path className="hz-l" d="M221 264l-14-1 8-11" /></g>
        <g data-tone="amber" data-on="4"><path className="hz-l hz-g" d="M132 263A104 104 0 0 1 73 204" /><path className="hz-l" d="M83 211l-11-9-3 14" /></g>
        <g data-tone="teal" data-on="5"><path className="hz-l hz-g" d="M73 128A104 104 0 0 1 132 69" /><path className="hz-l" d="M119 68l14 1-8 11" /></g>
        <g data-tone="azure" data-on="1 5">
          <circle className="hz-b hz-g" cx={170} cy={62} r={34} /><HoloGlyph name="speech" x={170} y={62} size={40} />
          <T x={170} y={16} k="k">Feedback</T>
        </g>
        <g data-tone="violet" data-on="2">
          <circle className="hz-b hz-g" cx={274} cy={166} r={34} /><HoloGlyph name="agent" x={274} y={164} size={42} />
          <T x={274} y={220} a="start" k="k">Agent</T>
        </g>
        <g data-tone="cyan" data-on="3">
          <circle className="hz-b hz-g" cx={170} cy={270} r={34} /><HoloGlyph name="check" x={170} y={270} size={42} />
          <T x={170} y={324} k="k">You compare</T>
        </g>
        <g data-tone="amber" data-on="2 4 5">
          <circle className="hz-b hz-g" cx={66} cy={166} r={34} /><HoloGlyph name="note" x={66} y={166} size={40} />
          <T x={66} y={220} a="end" k="k">Rules</T>
        </g>
        <g data-tone="amber" data-on="2" data-hide=""><path className="hz-run amb" d="M104 166H232" /><path className="hz-l" d="M226 159l9 7-9 7" /><T x={170} y={152}>reads</T></g>
        <g data-tone="azure" data-on="1" data-hide=""><text x={170} y={162} textAnchor="middle" className="hz-p12-num">24</text><T x={170} y={184}>this week</T></g>
        <g data-tone="cyan" data-on="3" data-hide=""><T x={170} y={150}>agent&apos;s choice</T><T x={170} y={171} k="k">vs</T><T x={170} y={192}>your choice</T></g>
        <g data-tone="amber" data-on="4" data-hide=""><T x={170} y={162}>Write down</T><T x={170} y={182}>what was missing</T></g>
        <g data-tone="teal" data-on="5" data-hide=""><T x={170} y={162} k="k">New messages</T><T x={170} y={182}>better rules</T></g>
      </svg>
    </HoloSteps>
  );
}

export function ThreeThatMatter() {
  const bad: Record<number, number> = { 6: 1, 12: 2, 14: 3 };
  return (
    <HoloFigure title="The agent got 21 of 24 right. These are the three it got wrong.">
      <div className="hz-p12-score">
        <div className="hz-p12-cells" role="img" aria-label="24 messages: 21 in the right queue and 3 in the wrong one." data-tone="teal">
          {Array.from({ length: 24 }, (_, i) => <i key={i} data-tone={bad[i] ? "red" : undefined}>{bad[i] ?? "✓"}</i>)}
        </div>
        <ol className="hz-p12-misses" data-tone="red">
          <li><i aria-hidden="true">1</i><span>A clinic could see another clinic&apos;s notes</span></li>
          <li><i aria-hidden="true">2</i><span>Someone asked you to delete a person&apos;s records</span></li>
          <li><i aria-hidden="true">3</i><span>A customer is thinking of leaving</span></li>
        </ol>
      </div>
    </HoloFigure>
  );
}

/* ---------- P2.4 */

export function OldRoad() {
  return (
    <HoloFigure title="While the agent is off, Sam's team sorts by hand">
      <svg viewBox="0 0 340 300" style={{ maxWidth: 500 }} role="img" aria-label="Feedback normally flows through the agent to the team queues. When the agent is switched off, that line is broken, and feedback goes round through Sam's team, who sort by hand. The agent's line restarts only after the rule is fixed and re-tested.">
        <g data-tone="azure">
          <HoloGlyph name="speech" x={32} y={150} size={46} /><T x={34} y={194}>Feedback</T>
          <HoloGlyph name="folder" x={308} y={150} size={46} /><T x={306} y={194}>Queues</T>
        </g>
        <g data-tone="red">
          <path className="hz-l" d="M62 142C88 142 84 74 118 74" strokeDasharray="3 6" opacity="0.7" />
          <path className="hz-l" d="M222 74C256 74 252 142 278 142" strokeDasharray="3 6" opacity="0.7" />
          <circle cx={91} cy={108} r={14} fill="var(--void)" /><HoloGlyph name="cross" x={91} y={108} size={34} />
        </g>
        <g data-tone="violet"><rect className="hz-b" x={118} y={42} width={104} height={64} /><HoloGlyph name="agent" x={170} y={73} size={46} /></g>
        <g data-tone="red"><T x={170} y={28} k="k">Agent: stopped</T></g>
        <T x={170} y={128} k="q">Fix, re-test,</T><T x={170} y={147} k="q">then restart</T>
        <g data-tone="teal">
          <path className="hz-l" opacity="0.4" d="M62 158C88 158 84 226 118 226M222 226C256 226 252 158 274 158" />
          <path className="hz-run hz-g amb" d="M62 158C88 158 84 226 118 226M222 226C256 226 252 158 274 158" />
          <rect className="hz-b hz-g" x={118} y={194} width={104} height={64} /><HoloGlyph name="people" x={170} y={226} size={48} />
          <T x={170} y={282} k="k">Sam&apos;s team, by hand</T>
        </g>
      </svg>
    </HoloFigure>
  );
}
