import { cost, SETTINGS, TASKS } from "@/components/toys/trust-model";
import { HoloFigure, Projector, type Tone } from "./holo";
import { HoloGlyph, HoloIcon, type HoloIconName } from "./icons";
import { HoloSteps } from "./steps";
import "./u3.css";

/* ---------------------------------------------------------------- U3.1 */

const HOURS = 20;
const pct = (h: number) => `${(h / HOURS) * 100}%`;
const CHECK_ALL = SETTINGS.find((s) => s.id === "checked")!.hours;

/** U3.1: what "Fifty runs" showed, drawn from the toy's own numbers. */
export function PriceOfMistake() {
  return (
    <HoloFigure title="Reading only a sample saves time when mistakes are quick to fix" caption="From the exercise above: 50 runs of each job, with three mistakes in each. The hours are made up.">
      <div className="hz-u3-price">
        <i className="hz-u3-mark" style={{ left: pct(CHECK_ALL) }} aria-hidden="true" />
        <p className="hz-u3-marked" style={{ marginLeft: pct(CHECK_ALL) }}>
          <b>Check each result</b> {CHECK_ALL.toFixed(1)} h for any job
        </p>
        <ul>
          {TASKS.map((t) => {
            const c = cost(t.id, "sampled");
            const worth = c.total < CHECK_ALL;
            return (
              <li key={t.id} data-tone={worth ? "teal" : "red"}>
                <p>
                  <b>{t.name}</b>
                  <span>
                    {c.total.toFixed(1)} h: {worth ? "read a sample" : "check each one"}
                  </span>
                </p>
                <div className="hz-u3-bar" aria-hidden="true">
                  <i data-tone="cyan" style={{ width: pct(c.looking) }} />
                  <i className="is-clean" style={{ width: pct(c.cleanup) }} />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="hz-u3-key">
        <b>If you only read a sample:</b>
        <span><i data-tone="cyan" aria-hidden="true" /> reading it</span>
        <span><i data-tone="red" className="is-clean" aria-hidden="true" /> cleaning up mistakes</span>
      </div>
    </HoloFigure>
  );
}

const RUNGS: { name: string; you: string; gate: string; agents: number[]; tone: Tone }[] = [
  { name: "Unattended", you: "It runs while you do something else.", gate: "set limits it can't cross, and have someone read a sample.", agents: [186], tone: "cyan" },
  { name: "Parallel", you: "Two or more agents work at once.", gate: "make sure the jobs don't depend on each other, and that you have time to read all the results.", agents: [140, 178], tone: "cyan" },
  { name: "Longer", you: "You hand over a bigger job.", gate: "agree on a plan, and on when it should stop.", agents: [116], tone: "cyan" },
  { name: "Checked", you: "It works alone, and you read each result.", gate: "watch enough runs to know what its mistakes look like.", agents: [86], tone: "cyan" },
  { name: "Watched", you: "You approve each step.", gate: "", agents: [56], tone: "teal" },
];

/** U3.1: the ladder itself, with the gap between you and the agent widening as you climb. */
export function TrustLadder() {
  return (
    <HoloFigure title="The agent does more without you on each rung" caption="If the model or its instructions change, go down a rung, check a few runs, and then move back up.">
      <ol className="hz-u3-ladder" reversed>
        {RUNGS.map((r, i) => (
          <li key={r.name} data-tone={r.tone}>
            <i className="hz-u3-rung" aria-hidden="true" />
            <span className="hz-u3-num" aria-hidden="true">{RUNGS.length - i}</span>
            <p>
              <b>{r.name}</b> {r.you}
            </p>
            <p className="hz-u3-gate">{r.gate ? `Before you move here, ${r.gate}` : "Start here."}</p>
            <svg viewBox="0 0 208 44" aria-hidden="true" className="hz-u3-gap">
              <g data-tone="azure">
                <HoloGlyph name="person" x={20} y={22} size={34} />
                {r.agents[0] > 60 && <path className="hz-q" strokeDasharray="2 5" d={`M40 24H${r.agents[0] - 20}`} />}
              </g>
              <g data-tone="violet">
                {r.agents.map((x) => (
                  <HoloGlyph key={x} name="agent" x={x} y={22} size={34} />
                ))}
              </g>
            </svg>
          </li>
        ))}
      </ol>
    </HoloFigure>
  );
}

type Block = { at: number; len: number; text: string };
function Lane({ who, tone, row, end }: { who: string; tone: Tone; row: Block[]; end?: Block }) {
  return (
    <div className="hz-u3-lane" data-tone={tone}>
      <small>{who}</small>
      {row.map((b) => (
        <span key={b.text} style={{ gridColumn: `${b.at} / span ${b.len}` }}>{b.text}</span>
      ))}
      {end && <span className="is-end" style={{ gridColumn: `${end.at} / span ${end.len}` }}>{end.text}</span>}
    </div>
  );
}

/** U3.2: agents' time overlaps, the reader's doesn't. */
export function YourTimeDoesnt() {
  return (
    <HoloFigure title="Two agents can write at once, but you read one article at a time" caption="Time runs from left to right. “Join” is when you combine the two articles and check that they agree. “Free” is the time you save. The lengths are made up to show the pattern, so compare them with your own times from the lab.">
      <div className="hz-u3-time">
        <div>
          <h4>One after the other</h4>
          <Lane who="Agents" tone="violet" row={[{ at: 1, len: 6, text: "Job 1" }, { at: 13, len: 6, text: "Job 2" }]} />
          <Lane who="You" tone="cyan" row={[{ at: 7, len: 6, text: "Read 1" }, { at: 19, len: 6, text: "Read 2" }]} />
        </div>
        <div>
          <h4>Both at once</h4>
          <Lane who="Agents" tone="violet" row={[{ at: 1, len: 6, text: "Job 1" }]} />
          <div className="hz-u3-lane" data-tone="violet" style={{ borderTop: 0, paddingTop: 0 }}>
            <span style={{ gridColumn: "1 / span 6" }}>Job 2</span>
          </div>
          <Lane who="You" tone="cyan" row={[{ at: 7, len: 6, text: "Read 1" }, { at: 13, len: 6, text: "Read 2" }, { at: 19, len: 3, text: "Join" }]} end={{ at: 22, len: 3, text: "Free" }} />
        </div>
      </div>
    </HoloFigure>
  );
}

/* ---------------------------------------------------------------- U3.3 */

type Part = { when?: string; title: string; text: string; icon: HoloIconName; tone: Tone };
const NEEDS: { ask: string; hint: string; parts: Part[] }[] = [
  {
    ask: "It needs to know something",
    hint: "An instruction, a fact or a how-to",
    parts: [
      { when: "Only for now", title: "Prompt", text: "Don't count on it next session.", icon: "speech", tone: "azure" },
      { when: "Nearly everything", title: "CLAUDE.md", text: "Read at the start of every session.", icon: "note", tone: "azure" },
      { when: "One kind of job", title: "Skill", text: "Opened when that job comes up.", icon: "book", tone: "azure" },
    ],
  },
  { ask: "It knows the rule, but it doesn't always follow it", hint: "And you need it to, every time", parts: [{ title: "Hook", text: "Runs by itself. The check has to be simple enough for a script.", icon: "lock", tone: "cyan" }] },
  { ask: "It can't open something it needs", hint: "You keep copying it in from another system", parts: [{ title: "MCP connection", text: "Lets the agent use that system itself.", icon: "plug", tone: "cyan" }] },
  { ask: "It has to read a lot to find one answer", hint: "And all that reading would fill up your session", parts: [{ title: "Subagent", text: "Does the reading separately and brings back the answer.", icon: "agent", tone: "cyan" }] },
];

/** U3.3: the U1.3 flowchart, with the three parts it left out. */
export function WhichPart() {
  return (
    <HoloFigure title="What's going wrong, and what to use" caption="If none of these is happening, you don't need to add anything. Everything you add is one more thing to look after.">
      <ul className="hz-u3-pick">
        {NEEDS.map((n) => (
          <li key={n.ask}>
            <div className="hz-ask">
              <p>{n.ask}</p>
              <small>{n.hint}</small>
            </div>
            <i className="hz-u3-stem" aria-hidden="true" />
            <ul className="hz-u3-ends">
              {n.parts.map((p) => (
                <li key={p.title}>
                  <div className="hz-end" data-tone={p.tone}>
                    <HoloIcon name={p.icon} />
                    <p>
                      {p.when && <em>{p.when}</em>}
                      <b>{p.title}</b>
                      <span>{p.text}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </HoloFigure>
  );
}

const MOMENTS: { when: string; what: string; icon: HoloIconName; tone: Tone }[] = [
  { when: "A session starts", what: "Tell the agent today's date, so it gets “next Friday” right.", icon: "clock", tone: "azure" },
  { when: "Before an edit", what: "Stop it if the file is in published/, as in the lab.", icon: "lock", tone: "cyan" },
  { when: "After an edit", what: "Check the links, and tell the agent about any that are broken.", icon: "search", tone: "azure" },
  { when: "The agent says it's done", what: "Run the tests, and send it back to work if any fail.", icon: "flag", tone: "azure" },
];

/** U3.3: where on the path of a session a hook can sit. */
export function HookMoments() {
  return (
    <HoloFigure title="Four moments when a hook can run">
      <ol className="hz-u3-path">
        {MOMENTS.map((m) => (
          <li key={m.when} data-tone={m.tone}>
            <div className="hz-u3-door">
              <HoloIcon name={m.icon} />
            </div>
            <b>{m.when}</b>
            <span>{m.what}</span>
          </li>
        ))}
      </ol>
    </HoloFigure>
  );
}

/* ---------------------------------------------------------------- U3.4 */

/** U3.4: the contract is a dashed line the agent can slip over; the command's limits are a wall. */
export function WordsAndWalls() {
  return (
    <HoloFigure title="The contract asks, and the command blocks" caption="The agent makes a mistake and goes past what the contract asked for. The command still doesn't let it change the pricing page.">
      <svg viewBox="0 0 340 372" className="hz-u3-scene" role="img" aria-label="An agent and its articles sit inside a dashed box marked The contract: what you want. Around that is a solid box marked The command: what's allowed, with limits on tools, folders, steps and spending. A mistake crosses the dashed line but stops at the solid one, so the pricing page outside isn't changed.">
        <g data-tone="cyan">
          <text className="hz-t is-k" x="12" y="24">The command: what&apos;s allowed</text>
          <rect className="hz-l hz-g" x="12" y="38" width="316" height="238" strokeWidth="4" />
          <rect className="hz-q" x="19" y="45" width="302" height="224" />
          {["Tools", "Folders", "Steps", "Spend"].map((t, i) => (
            <g key={t}>
              <rect className="hz-b" x="244" y={62 + i * 50} width="84" height="36" />
              <text className="hz-t" x="286" y={85 + i * 50} textAnchor="middle">{t}</text>
            </g>
          ))}
        </g>
        <g data-tone="azure">
          <text className="hz-t is-k" x="32" y="72">The contract:</text>
          <text className="hz-t" x="32" y="92">what you want</text>
          <rect className="hz-l" x="32" y="104" width="196" height="112" strokeDasharray="7 6" />
          <HoloGlyph name="folder" x={180} y={152} size={56} />
          <text className="hz-t" x="180" y="200" textAnchor="middle">articles</text>
        </g>
        <Projector cx={82} cy={186} rx={38} beam={52} />
        <g data-tone="violet" className="hz-float amb">
          <HoloGlyph name="agent" x={82} y={148} size={54} />
        </g>
        <g data-tone="amber">
          <path className="hz-run amb" d="M82 200V266" />
          <text className="hz-t is-k" x="96" y="246">a mistake</text>
        </g>
        <g data-tone="red">
          <path className="hz-l hz-g" strokeWidth="3" d="M72 266L92 286M92 266L72 286" />
        </g>
        <g data-tone="teal">
          <HoloGlyph name="note" x={82} y={330} size={50} />
          <text className="hz-t is-k" x="116" y="327">Pricing page</text>
          <text className="hz-t" x="116" y="348">not changed</text>
        </g>
      </svg>
    </HoloFigure>
  );
}

const COLS = 8;
const cell = (n: number) => ({ x: 14 + (n % COLS) * 32, y: 44 + Math.floor(n / COLS) * 32 });
/** Lit squares for one pass of the audit. */
function Cells({ at, tone, mark, on }: { at: number[]; tone: Tone; mark: string; on: string }) {
  return (
    <g data-on={on} data-hide="" data-tone={tone}>
      {at.map((n) => {
        const { x, y } = cell(n);
        return (
          <g key={n}>
            <rect className="hz-b hz-g" x={x} y={y} width="26" height="26" strokeWidth="2" />
            <text className="hz-t is-k" x={x + 13} y={y + 19} textAnchor="middle">{mark}</text>
          </g>
        );
      })}
    </g>
  );
}

/** U3.4: which of a night's 40 items you actually open, and in what order. */
export function NightAudit() {
  return (
    <HoloSteps
      title="What to open first after a run of 40 articles"
      steps={[
        { label: "Did it change anything else?", text: "Look for files it wasn't supposed to touch. Here there's one. Find out how that happened before you trust the rest." },
        { label: "What did it park?", text: "It left three articles for you, each with a question. If you expected some hard ones and it parked none, it may have guessed." },
        { label: "Does the log match the changes?", text: "Look for a change the log doesn't mention, or an article the log calls fixed when nothing changed. Here, one doesn't match." },
        { label: "Read some of the fixes", text: "Start with the ones where a mistake would hurt a customer most, like prices. Here you read five, so you've opened 10 files in all instead of 40." },
      ]}
    >
      <svg viewBox="0 0 340 262" className="hz-u3-scene" role="img" aria-label="Forty squares, one for each article in the run, inside a box. Four steps light up a few at a time: one file outside the box, three parked articles, one that doesn't match the log, and five fixes to read.">
        <g data-tone="azure">
          <text className="hz-t is-k" x="6" y="22">40 articles, one night</text>
          <rect className="hz-l" x="6" y="36" width="266" height="170" />
          {Array.from({ length: 40 }, (_, n) => {
            const { x, y } = cell(n);
            return <rect key={n} className="hz-q" x={x} y={y} width="26" height="26" />;
          })}
        </g>
        <g data-on="1" data-hide="" data-tone="red">
          <rect className="hz-l hz-g" x="6" y="36" width="266" height="170" strokeWidth="2.5" />
        </g>
        <g data-on="1 2 3 4" data-tone="red">
          <path className="hz-l" strokeDasharray="3 4" d="M273 121H293" />
          <rect className="hz-b hz-g" x="295" y="108" width="26" height="26" strokeWidth="2" />
          <text className="hz-t is-k" x="308" y="127" textAnchor="middle">!</text>
        </g>
        <Cells at={[11, 21, 34]} tone="amber" mark="?" on="2 3 4" />
        <Cells at={[25]} tone="red" mark="≠" on="3 4" />
        <Cells at={[1, 6, 16, 30, 39]} tone="cyan" mark="✓" on="4" />
        {[
          { x: 6, text: "! outside", tone: "red" as const, on: "1 2 3 4" },
          { x: 86, text: "? parked", tone: "amber" as const, on: "2 3 4" },
          { x: 164, text: "≠ log", tone: "red" as const, on: "3 4" },
          { x: 222, text: "✓ read", tone: "cyan" as const, on: "4" },
        ].map((k) => (
          <g key={k.text} data-on={k.on} data-hide="" data-tone={k.tone}>
            <text className="hz-t is-k" x={k.x} y="238">{k.text}</text>
          </g>
        ))}
      </svg>
    </HoloSteps>
  );
}
