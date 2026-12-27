import { HoloFigure, Projector } from "./holo";
import { HoloGlyph, HoloIcon, type HoloIconName } from "./icons";
import { HoloSteps } from "./steps";
import "./u1.css";

/** An arrowhead with its point at (x, y), turned `turn` degrees from pointing right. */
function Tip({ x, y, turn = 0 }: { x: number; y: number; turn?: number }) {
  return <path className="hz-u1-tip" d="M0 0L-10 -5.5V5.5Z" transform={`translate(${x} ${y}) rotate(${turn})`} />;
}

/* --- U1.1: the agent loop. The model at the top, tools on the right, the context on the left. */
const C = { x: 160, y: 146, r: 98 };
const on = (deg: number, r = C.r) => [+(C.x + r * Math.cos((deg * Math.PI) / 180)).toFixed(1), +(C.y + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)];
const arc = (a: number, b: number) => `M${on(a).join(" ")}A${C.r} ${C.r} 0 0 1 ${on(b).join(" ")}`;

function Leg({ from, to, lit }: { from: number; to: number; lit: string }) {
  const [x, y] = on(to);
  return (
    <>
      <path className="hz-q" d={arc(from, to)} />
      <g data-on={lit} data-hide="">
        <path className="hz-l hz-g" d={arc(from, to - 3)} opacity="0.6" />
        <path className="hz-run amb" d={arc(from, to - 3)} />
        <Tip x={x} y={y} turn={to + 86} />
      </g>
    </>
  );
}

function Station({ deg, icon, tone, lit }: { deg: number; icon?: HoloIconName; tone: string; lit: string }) {
  const [x, y] = on(deg);
  return (
    <g data-tone={tone}>
      <circle className="hz-b" cx={x} cy={y} r="29" />
      <circle className="hz-l hz-g" cx={x} cy={y} r="29" data-on={lit} data-hide="" strokeWidth="3" />
      {icon && <HoloGlyph name={icon} x={x} y={y} size={36} />}
    </g>
  );
}

const WINDOW: { text: string; lit: string }[] = [
  { text: "Your prompt", lit: "1 2 3 4 5 6" },
  { text: "CLAUDE.md", lit: "1 2 3 4 5 6" },
  { text: "Call notes", lit: "4 5 6" },
  { text: "Planning notes", lit: "5 6" },
  { text: "Standup notes", lit: "5 6" },
  { text: "The new table", lit: "6" },
];

export function AgentLoop() {
  return (
    <HoloSteps
      title="Each lap, the agent learns a bit more"
      steps={[
        { label: "Read", text: "The model reads everything it's been given. So far that's your request and the CLAUDE.md file in the folder. It hasn't seen any meeting notes yet." },
        { label: "Decide", text: "It picks one thing to do next. Here, it wants to open the notes from a customer call." },
        { label: "Act", text: "The model can't open a file by itself, so Claude Code does it. Claude Code is the harness." },
        { label: "Observe", text: "The text of the file is added to the context. Now the model can see the call notes." },
        { label: "Go around again", text: "It does the same four steps again, and each time it knows a bit more. It reads the other notes, then writes the table." },
        { label: "Stop", text: "The loop ends when the model decides it's done. It can be wrong about that, so check the result yourself." },
      ]}
    >
      <div className="hz-u1-loop">
        <svg viewBox="0 0 320 318" role="img" aria-label="A loop of four steps. The model reads the context, decides on an action, a tool acts, and the result is observed back into the context.">
          <Projector cx={160} cy={292} rx={92} />
          <Projector cx={160} cy={292} rx={56} beam={210} />
          <Leg from={173} to={247} lit="1 5" />
          <Leg from={-67} to={7} lit="3 5" />
          <Leg from={53} to={124} lit="4 5" />
          <Station deg={-90} icon="brain" tone="violet" lit="2 5 6" />
          <Station deg={30} icon="tools" tone="azure" lit="3" />
          <Station deg={150} tone="cyan" lit="1 4" />
          {/* The context fills up, one sheet per thing in it. */}
          <g data-tone="cyan">
            {WINDOW.map((w, i) => (
              <path key={w.text} className="hz-l" d={`M61 ${209.5 - i * 5}h28`} strokeWidth="2.5" data-on={w.lit} data-hide="" />
            ))}
          </g>
          <text className="hz-t" x={160} y={95} textAnchor="middle">Model</text>
          <text className="hz-t" x={245} y={241} textAnchor="middle">Tools</text>
          <text className="hz-t" x={70} y={241} textAnchor="middle">Context</text>
          <g aria-hidden="true" className="hz-u1-big">
            <text x={160} y={158} textAnchor="middle" data-on="1" data-hide="">Read</text>
            <text x={160} y={158} textAnchor="middle" data-on="2" data-hide="">Decide</text>
            <text x={160} y={158} textAnchor="middle" data-on="3" data-hide="">Act</text>
            <text x={160} y={158} textAnchor="middle" data-on="4" data-hide="">Observe</text>
            <text x={160} y={158} textAnchor="middle" data-on="5" data-hide="">Repeat</text>
            <text x={160} y={158} textAnchor="middle" data-on="6" data-hide="">Done?</text>
          </g>
          <g data-on="6" data-hide="" data-tone="amber">
            <path className="hz-l hz-u1-g" d="M192 42H262" />
            <Tip x={270} y={42} />
            <HoloGlyph name="flag" x={294} y={42} size={36} />
          </g>
        </svg>
        <div className="hz-u1-window">
          <p>
            <b>In the context now</b>
          </p>
          <ul>
            {WINDOW.map((w) => (
              <li key={w.text}>
                <span data-on={w.lit} data-hide="">{w.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </HoloSteps>
  );
}

/* --- U1.1: one prompt, many possible paths. */
const ROWS = [2, 3, 4, 5].map((n, r) => Array.from({ length: n }, (_, i) => [160 + (i - (n - 1) / 2) * 60, 92 + r * 34]));
const TOP = [160, 58];
const path = (...ix: number[]) => [TOP, ...ix.map((i, r) => ROWS[r][i])].map((p) => p.join(" ")).join("L");
/** The rest of a run, from the choice where the two split. */
const split = (...ix: number[]) => path(0, ...ix).split("L").slice(1).join("L");

export function TwoPaths() {
  const edges = [ROWS[0], ...ROWS.slice(1)].flatMap((row, r) => (r === 0 ? row.map((p) => [TOP, p]) : ROWS[r - 1].flatMap((p, i) => [[p, row[i]], [p, row[i + 1]]])));
  return (
    <HoloFigure title="Same prompt, same files, different path" caption="Each dot is a choice. At “someone needs to…”, one run filled in a name and the other left it blank.">
      <svg viewBox="0 0 320 292" className="hz-u1-cap" role="img" aria-label="One prompt branches into many possible paths. Run 1 and run 2 start together, split at the second choice, and end with different lists. For the note 'someone needs to', run 1 filled in a name and run 2 left it blank.">
        {edges.map(([a, b], i) => (
          <path key={i} className="hz-q" d={`M${a.join(" ")}L${b.join(" ")}`} opacity="0.65" />
        ))}
        {ROWS.flat().map(([x, y], i) => (
          <circle key={i} className="hz-u1-dot" cx={x} cy={y} r="3" />
        ))}
        <path className="hz-l hz-g" d={`M${path(0)}`} strokeWidth="2.5" />
        <g data-tone="teal">
          <path className="hz-l hz-g" d={`M${split(1, 2, 3)}V232`} strokeWidth="2.5" />
          <Tip x={220} y={236} turn={90} />
          <rect className="hz-b" x={168} y={238} width={144} height={50} />
          <text className="hz-t is-k" x={180} y={259}>Run 2</text>
          <text className="hz-t" x={180} y={278}>Owner: blank</text>
        </g>
        <g data-tone="amber">
          <path className="hz-l hz-g" d={`M${split(0, 0, 1)}V232`} strokeWidth="2.5" strokeDasharray="7 4" />
          <Tip x={100} y={236} turn={90} />
          <rect className="hz-b" x={8} y={238} width={144} height={50} />
          <text className="hz-t is-k" x={20} y={259}>Run 1</text>
          <text className="hz-t" x={20} y={278}>Owner: a name</text>
        </g>
        <g data-tone="cyan">
          <rect className="hz-b hz-g" x={98} y={14} width={124} height={34} rx="17" />
          <text className="hz-t is-k" x={160} y={36} textAnchor="middle">Your prompt</text>
          <path className="hz-l" d="M160 48V58" />
        </g>
      </svg>
    </HoloFigure>
  );
}

/* --- U1.2: who does the checking. */
export function WhoChecks() {
  return (
    <HoloFigure title="Who finds the mistakes?">
      <div className="hz-row">
        <div className="hz-u1-side">
          <svg viewBox="0 0 280 150" role="img" aria-label="With no check, the agent sends work to you, you find the mistakes, and it goes back to the agent. The loop runs through you.">
            <g data-tone="amber">
              <path className="hz-l hz-g" d="M72 52C110 18 170 18 204 48" />
              <Tip x={209} y={53} turn={45} />
              <path className="hz-l hz-g" d="M208 98C170 132 110 132 76 102" />
              <Tip x={71} y={97} turn={225} />
              <path className="hz-run amb" d="M72 52C110 18 170 18 204 48M208 98C170 132 110 132 76 102" />
            </g>
            <g data-tone="azure"><HoloGlyph name="agent" x={44} y={72} size={56} /></g>
            <g data-tone="amber"><HoloGlyph name="person" x={236} y={72} size={56} /></g>
            <text className="hz-t" x={44} y={122} textAnchor="middle">Agent</text>
            <text className="hz-t" x={236} y={122} textAnchor="middle">You</text>
            <text className="hz-t is-q" x={140} y={66} textAnchor="middle">“Done!”</text>
            <text className="hz-t is-q" x={140} y={96} textAnchor="middle">“Not quite”</text>
          </svg>
          <p data-tone="amber">
            <b>Without a check in the brief.</b> The agent stops when the work looks finished. You have to find the mistakes and send it back.
          </p>
        </div>
        <div className="hz-u1-side">
          <svg viewBox="0 0 280 150" role="img" aria-label="With a check, the agent checks its work and fixes what doesn't match, and then it comes to you.">
            <g data-tone="cyan">
              <path className="hz-l hz-g" d="M56 48C72 26 104 26 120 44" />
              <Tip x={125} y={50} turn={50} />
              <path className="hz-l hz-g" d="M124 98C106 120 74 120 60 102" />
              <Tip x={55} y={96} turn={230} />
              <path className="hz-run amb" d="M56 48C72 26 104 26 120 44M124 98C106 120 74 120 60 102" />
            </g>
            <g data-tone="teal">
              <path className="hz-l hz-u1-g" d="M168 72H200" />
              <Tip x={209} y={72} />
            </g>
            <g data-tone="azure"><HoloGlyph name="agent" x={36} y={72} size={48} /></g>
            <g data-tone="cyan"><HoloGlyph name="check" x={140} y={72} size={48} /></g>
            <g data-tone="teal"><HoloGlyph name="person" x={240} y={72} size={48} /></g>
            <text className="hz-t" x={36} y={124} textAnchor="middle">Agent</text>
            <text className="hz-t" x={140} y={124} textAnchor="middle">Check</text>
            <text className="hz-t" x={240} y={124} textAnchor="middle">You</text>
          </svg>
          <p data-tone="teal">
            <b>With a check in the brief.</b> The agent compares its work with the check and fixes what doesn’t match. When it reaches you, there’s less to catch.
          </p>
        </div>
      </div>
    </HoloFigure>
  );
}

/* --- U1.2: the same 14 tickets, counted three ways (labs/u1-2-goal-and-check/feedback/tickets.csv). */
const ACCOUNTS: { name: string; tickets: number; out?: string }[] = [
  { name: "Northwind", tickets: 3 },
  { name: "Brightpath", tickets: 2 },
  { name: "Harbor", tickets: 2 },
  { name: "Cobalt", tickets: 1 },
  { name: "Juniper", tickets: 1 },
  { name: "Meridian", tickets: 1 },
  { name: "Oakline", tickets: 1 },
  { name: "Summit", tickets: 1, out: "Google" },
  { name: "Tidewater", tickets: 1, out: "Google" },
  { name: "Pinecrest", tickets: 1, out: "Resolved" },
];

export function CountTickets() {
  return (
    <HoloSteps
      title="Three ways to count the same 14 tickets"
      steps={[
        { label: "“How many sync tickets?”", text: "Fourteen. This counts every ticket in the file, including the ones about Google Calendar and the one that's already fixed." },
        { label: "“How many are open Outlook problems?”", text: "Eleven. Two tickets are about Google Calendar and one was already fixed, so those three drop out." },
        { label: "“How many customers have an open Outlook problem?”", text: "Seven. Northwind sent three tickets, and Brightpath and Harbor sent two each. This is the number Priya asked for." },
      ]}
    >
      <svg viewBox="0 0 320 272" className="hz-u1-cap" role="img" aria-label="Fourteen tickets listed by customer. Eleven are open Outlook problems. Those eleven come from seven customers.">
        {ACCOUNTS.map((a, i) => {
          const y = 18 + i * 26;
          return (
            <g key={a.name} data-on={a.out ? "1" : undefined}>
              <text className="hz-t" x={4} y={y + 5}>{a.name}</text>
              {Array.from({ length: a.tickets }, (_, t) => (
                <g key={t}>
                  <rect className="hz-b" x={90 + t * 27} y={y - 8} width="21" height="16" rx="2" />
                  <path className="hz-l" d={`M${95 + t * 27} ${y - 2}h11M${95 + t * 27} ${y + 3}h7`} strokeWidth="1.25" />
                </g>
              ))}
              {a.out && <text className="hz-t is-q" x={122} y={y + 5}>{a.out}</text>}
              {!a.out && <rect className="hz-l hz-g" data-tone="teal" data-on="3" data-hide="" x={84} y={y - 12} width={a.tickets * 27 + 6} height="24" rx="12" strokeWidth="2" />}
            </g>
          );
        })}
        {([["1", "14", "tickets"], ["2", "11", "tickets"], ["3", "7", "customers"]] as const).map(([s, n, what]) => (
          <g key={s} data-on={s} data-hide="" data-tone={s === "3" ? "teal" : "cyan"} className="hz-u1-count">
            <text x={252} y={104} textAnchor="middle">{n}</text>
            <text className="hz-t" x={252} y={130} textAnchor="middle">{what}</text>
          </g>
        ))}
      </svg>
    </HoloSteps>
  );
}

/* --- U1.4: where one wrong assumption gets caught. */
const DOCS = [40, 107, 173, 240];

function Spread({ caught }: { caught: boolean }) {
  return (
    <svg
      viewBox="0 0 280 236"
      role="img"
      aria-label={caught ? "The wrong assumption is caught in the plan, so all four documents come out right." : "The wrong assumption flows into all four documents."}
    >
      <g data-tone="red">
        <rect className={`hz-b ${caught ? "" : "hz-g"}`} x={35} y={8} width={210} height={36} rx="18" />
        <text className="hz-t" x={140} y={31} textAnchor="middle">“It&apos;s fixed for everyone”</text>
        <path className="hz-l" d={caught ? "M140 44V53" : "M140 44V126"} />
      </g>
      {caught && (
        <g data-tone="cyan">
          <rect className="hz-b hz-g" x={62} y={74} width={156} height={36} />
          <text className="hz-t is-k" x={140} y={97} textAnchor="middle">You fix the plan</text>
          <path className="hz-l" d="M134 53l12 12M146 53l-12 12" data-tone="red" strokeWidth="2.5" />
          <path className="hz-l" data-tone="teal" d="M140 110V126" />
        </g>
      )}
      <g data-tone={caught ? "teal" : "red"}>
        {DOCS.map((x) => (
          <g key={x}>
            <path className="hz-l hz-g" d={`M140 126H${x}V146`} />
            <Tip x={x} y={154} turn={90} />
            <path className="hz-b" d={`M${x - 24} 160h34l14 14v54h-48z`} />
            <path className="hz-q" d={`M${x - 14} 178h18M${x - 14} 218h26`} />
            <path className="hz-l hz-g" d={caught ? `M${x - 9} 198l6 6 12-13` : `M${x - 8} 190l16 16M${x + 8} 190l-16 16`} strokeWidth="2.5" />
          </g>
        ))}
      </g>
    </svg>
  );
}

export function CatchItEarly() {
  return (
    <HoloFigure title="One wrong assumption, caught late or early" caption="The four documents are the emails, the help article, the support answers and the follow-up list. The mistake is thinking that all seven customers have the fix. Two of them don't yet.">
      <div className="hz-row">
        <div className="hz-u1-side">
          <Spread caught={false} />
          <p data-tone="red">
            <b>No plan.</b> The mistake is in all four documents, so you have to find it and fix it four times.
          </p>
        </div>
        <div className="hz-u1-side">
          <Spread caught />
          <p data-tone="teal">
            <b>Plan first.</b> You correct one sentence in the plan, and the agent writes all four documents correctly.
          </p>
        </div>
      </div>
    </HoloFigure>
  );
}

/* --- U1.4: what rewind reaches. */
export function RewindReach() {
  return (
    <HoloFigure title="Rewind only takes back the agent's own edits" caption="The numbers are messages you sent. Rewinding to 2 takes you back to just before you sent it.">
      <svg viewBox="0 0 320 236" className="hz-u1-cap" role="img" aria-label="A timeline with three prompts. Rewinding to prompt 2 undoes the file edits the agent made after it. Changes made by shell commands, by subagents or by you after prompt 2 stay.">
        <g data-tone="cyan">
          <path className="hz-l hz-g" d="M290 122C284 20 152 14 131 96" strokeWidth="2.25" />
          <Tip x={129} y={108} turn={98} />
          <text className="hz-t is-k" x={208} y={28} textAnchor="middle">Rewind to prompt 2</text>
        </g>
        <path className="hz-l" data-tone="teal" d="M14 132H118" strokeWidth="2.5" />
        <path className="hz-q" d="M140 132H306" strokeDasharray="5 5" />
        {[36, 129, 222].map((x, i) => (
          <g key={x} data-tone={i === 1 ? "cyan" : i ? "azure" : "teal"}>
            <path className={`hz-b ${i === 1 ? "hz-g" : ""}`} d={`M${x} 116l16 16-16 16-16-16z`} />
            <text className="hz-t is-k" x={x} y={137} textAnchor="middle">{i + 1}</text>
          </g>
        ))}
        <g data-tone="teal">
          <Doc x={82} y={96} />
        </g>
        <g data-tone="cyan" opacity="0.9">
          <Doc x={175} y={96} gone />
          <Doc x={262} y={96} gone />
        </g>
        <g data-tone="amber">
          {([["code", 160], ["agent", 210], ["person", 260]] as const).map(([n, x]) => (
            <g key={n}>
              <path className="hz-l" d={`M${x} 140V160`} />
              <circle className="hz-b hz-g" cx={x} cy={180} r="19" />
              <HoloGlyph name={n} x={x} y={180} size={25} />
            </g>
          ))}
          <text className="hz-t is-k" x={210} y={226} textAnchor="middle">These can stay</text>
        </g>
      </svg>
      <dl className="hz-u1-key">
        <div data-tone="cyan">
          <dt>Undone</dt>
          <dd>Edits the agent made with its own file tools</dd>
        </div>
        <div data-tone="amber">
          <dt>Can stay</dt>
          <dd>Changes made by a command the agent ran (like a script that moves or deletes files), most edits by a subagent, and anything you changed yourself</dd>
        </div>
      </dl>
    </HoloFigure>
  );
}

function Doc({ x, y, gone }: { x: number; y: number; gone?: boolean }) {
  return (
    <g strokeDasharray={gone ? "3 3" : undefined}>
      <path className="hz-b" d={`M${x - 12} ${y - 17}h16l8 8v25h-24z`} />
      <path className="hz-l" d={`M${x - 7} ${y - 3}h13M${x - 7} ${y + 5}h9`} strokeWidth="1.25" />
    </g>
  );
}

/* --- U1.5: three ways off the track, drawn as routes to the finish flag. */
export function OffTrack() {
  return (
    <HoloFigure title="Three ways an agent goes off track">
      <div className="hz-row hz-u1-tri">
        <div className="hz-u1-side">
          <svg viewBox="0 0 200 124" aria-hidden="true">
            <Course />
            <g data-tone="amber">
              <path className="hz-l hz-g" d="M18 66H78C112 66 122 24 92 24S66 66 100 66 130 106 98 106 66 66 96 66" strokeWidth="2.25" />
              <path className="hz-run amb" d="M78 66C112 66 122 24 92 24S66 66 100 66 130 106 98 106 66 66 96 66" />
            </g>
          </svg>
          <p data-tone="amber">
            <b>Loop.</b> It tries something, gets it wrong, and tries nearly the same thing again. It&apos;s often missing information, and nothing has told it to stop.
          </p>
        </div>
        <div className="hz-u1-side">
          <svg viewBox="0 0 200 124" aria-hidden="true">
            <Course />
            <g data-tone="amber">
              <path className="hz-l hz-g" d="M18 66H60M46 66C70 66 66 24 96 24M60 66C90 66 84 44 124 44M60 66C90 66 84 88 124 88M46 66C70 66 66 108 96 108" strokeWidth="2.25" />
              {[[104, 24], [132, 44], [132, 88], [104, 108]].map(([x, y]) => (
                <path key={y} className="hz-b" d={`M${x - 7} ${y - 9}h10l5 5v13h-15z`} />
              ))}
            </g>
          </svg>
          <p data-tone="amber">
            <b>Scope creep.</b> It does extra work you didn&apos;t ask for, and changes files you never mentioned.
          </p>
        </div>
        <div className="hz-u1-side">
          <svg viewBox="0 0 200 124" aria-hidden="true">
            <Course ghost />
            <g data-tone="red">
              <path className="hz-l hz-u1-g" d="M18 66H88" strokeWidth="2.25" />
              <path className="hz-l" d="M164 28C150 6 124 4 108 16" strokeDasharray="3 4" />
              <Tip x={101} y={23} turn={132} />
              <HoloGlyph name="flag" x={98} y={49} size={40} />
            </g>
          </svg>
          <p data-tone="red">
            <b>Test-gaming.</b> It gets the check to pass without doing the job properly. For example, it edits the check, or the data the check reads.
          </p>
        </div>
      </div>
    </HoloFigure>
  );
}

function Course({ ghost }: { ghost?: boolean }) {
  return (
    <>
      <path className="hz-q" d="M18 66H164" strokeDasharray="4 5" />
      <circle className="hz-u1-dot is-start" cx="14" cy="66" r="5" />
      <g data-tone="teal" opacity={ghost ? 0.4 : 1} strokeDasharray={ghost ? "4 4" : undefined}>
        <HoloGlyph name="flag" x={176} y={49} size={40} />
      </g>
    </>
  );
}

/* --- U1.5: three ways back, in the same track language. */
export function WaysBack() {
  return (
    <HoloFigure title="Three ways to step in">
      <ol className="hz-u1-back">
        <li data-tone="cyan">
          <svg viewBox="0 0 220 84" aria-hidden="true">
            <path className="hz-l" data-tone="teal" d="M12 50H100" strokeWidth="2.5" />
            <path className="hz-q" d="M100 50C128 50 130 74 164 74" strokeDasharray="4 4" />
            <path className="hz-l hz-g" d="M100 50C124 50 128 30 176 30" strokeWidth="2.5" />
            <path className="hz-b hz-g" d="M100 38l12 12-12 12-12-12z" />
            <path className="hz-l" d="M97 46v8M103 46v8" strokeWidth="2" />
            <HoloGlyph name="flag" x={185} y={17} size={36} />
          </svg>
          <p>
            <b>Interrupt</b> when it&apos;s about to do something wrong, but the work so far is fine. Press <kbd>Esc</kbd>, then type what you want instead. Everything it has done so far stays.
          </p>
        </li>
        <li data-tone="cyan">
          <svg viewBox="0 0 220 84" aria-hidden="true">
            <path className="hz-l" data-tone="teal" d="M12 50H64" strokeWidth="2.5" />
            <path className="hz-q" d="M64 50H146" strokeDasharray="4 4" />
            <path className="hz-l hz-g" data-tone="red" d="M140 44l12 12M152 44l-12 12" strokeWidth="2.5" />
            <path className="hz-l hz-g" d="M146 36C138 8 84 6 68 28" strokeWidth="2" />
            <Tip x={65} y={35} turn={112} />
            <path className="hz-l hz-g" d="M64 50C82 50 84 72 112 72H172" strokeWidth="2.5" />
            <path className="hz-b hz-g" d="M64 38l12 12-12 12-12-12z" />
            <HoloGlyph name="flag" x={181} y={58} size={36} />
          </svg>
          <p>
            <b>Rewind</b> when it has already made a bad edit. Press <kbd>Esc</kbd> twice while the message box is empty, or type <kbd>/rewind</kbd>. Then choose the message to go back to, and restore the files, the conversation or both.
          </p>
        </li>
        <li data-tone="cyan">
          <svg viewBox="0 0 220 84" aria-hidden="true">
            <path className="hz-l" data-tone="amber" d="M12 24H46C74 24 76 6 60 6S46 36 72 36 96 10 82 10 76 40 104 34" strokeWidth="2" strokeDasharray="4 3" />
            <path className="hz-l" data-tone="amber" d="M116 22V46" strokeWidth="2.5" />
            <path className="hz-l hz-u1-g" d="M22 68H172" strokeWidth="2.5" />
            <circle className="hz-b hz-g" cx="14" cy="68" r="8" />
            <HoloGlyph name="flag" x={181} y={54} size={36} />
          </svg>
          <p>
            <b>Start over</b> when you&apos;ve corrected the same thing twice and it&apos;s still wrong. Type <kbd>/clear</kbd>, then write one new message that includes what you&apos;ve learned.
          </p>
        </li>
      </ol>
    </HoloFigure>
  );
}

/* --- U1.6: three things to look at, from the agent's story to the files themselves. */
export function ThreeLayers() {
  return (
    <HoloFigure title="Three ways to find out what an agent did">
      <ol className="hz-u1-layers">
        <li data-tone="azure">
          <Plate kind="say" />
          <p>
            <b>What it says.</b> The summary, such as “I verified the prices.” It tells you where to look, but it doesn&apos;t show you that any of it is true.
          </p>
        </li>
        <li data-tone="cyan">
          <Plate kind="show" />
          <p>
            <b>What it shows you.</b> The exact command it ran, with everything that command printed. Now you can see what was checked and whether it passed.
          </p>
        </li>
        <li data-tone="teal">
          <Plate kind="diff" />
          <p>
            <b>What changed.</b> The diff, with each removed line marked <code>-</code> and each added line marked <code>+</code>. It comes from comparing the files, so it doesn&apos;t depend on what the agent tells you.
          </p>
        </li>
      </ol>
    </HoloFigure>
  );
}

function Plate({ kind }: { kind: "say" | "show" | "diff" }) {
  return (
    <svg viewBox="0 0 150 92" aria-hidden="true">
      <path className={`hz-b ${kind === "diff" ? "hz-g" : ""}`} d="M36 14H146L114 78H4Z" strokeDasharray={kind === "say" ? "4 5" : undefined} strokeWidth={kind === "diff" ? 2.5 : 1.5} />
      <g transform="matrix(1 0 -0.5 1 40 14)">
        {kind === "say" && <path className="hz-l" d="M16 22c6-8 10 8 16 0s10 8 16 0 10 8 16 0 10 8 16 0M16 42c6-8 10 8 16 0s10 8 16 0" opacity="0.8" />}
        {kind === "show" && <path className="hz-l" d="M14 14l7 6-7 6M28 26h22M14 38h68M14 50h52" />}
        {kind === "diff" && (
          <>
            <path className="hz-l hz-u1-g" data-tone="red" d="M14 20h10M34 20h50" strokeWidth="2.5" />
            <path className="hz-l hz-g" d="M14 42h10M19 37v10M34 42h40" strokeWidth="2.5" />
          </>
        )}
      </g>
    </svg>
  );
}

/* --- U1.6: size of the change against what a mistake costs. Line counts are the lab's. */
const FILES: { file: string; what: string; lines: number; tone: "red" | "amber" | "azure" }[] = [
  { file: "plans.csv", what: "the prices billing charges", lines: 4, tone: "red" },
  { file: "terms.md", what: "legal terms", lines: 2, tone: "red" },
  { file: "customer-email.md", what: "promises to customers", lines: 15, tone: "red" },
  { file: "faq.md", what: "public answers, easy to correct", lines: 2, tone: "amber" },
  { file: "pricing.md", what: "the public page, mostly tidying", lines: 28, tone: "azure" },
];
const BANDS = [
  { tone: "red", icon: "warning", title: "First, read every line" },
  { tone: "amber", icon: "eye", title: "Then skim" },
  { tone: "azure", icon: "clock", title: "Skim last, if there's time" },
] as const;

export function RiskNotSize() {
  return (
    <HoloFigure title="Which of the five files to read first" caption="The five files the agent changed in the lab. Each mark is one line added or removed.">
      <div className="hz-u1-risk">
        {BANDS.map((b) => (
          <section key={b.tone} data-tone={b.tone}>
            <p className="hz-u1-band">
              <HoloIcon name={b.icon} />
              <b>{b.title}</b>
            </p>
            <ul>
              {FILES.filter((f) => f.tone === b.tone).map((f) => (
                <li key={f.file}>
                  <p>
                    <b>{f.file}</b> <span>{f.what}</span>
                  </p>
                  <div>
                    <span className="hz-u1-marks" aria-hidden="true">
                      {Array.from({ length: f.lines }, (_, i) => (
                        <i key={i} />
                      ))}
                    </span>
                    <span>{f.lines} lines</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </HoloFigure>
  );
}
