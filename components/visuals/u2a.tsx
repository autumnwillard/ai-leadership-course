import type { ReactNode } from "react";
import { HoloFigure, type Tone } from "./holo";
import { HoloGlyph, HoloIcon } from "./icons";
import { HoloSteps } from "./steps";
import "./u2a.css";

function Scene({ h, label, children }: { h: number; label: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 340 ${h}`} role="img" aria-label={label} className="hz-u2a-svg">
      {children}
    </svg>
  );
}

/* --- U2.1 */

function QuoteBox({ y, tone, children }: { y: number; tone: Tone; children: string }) {
  return (
    <g data-tone={tone}>
      <rect className="hz-b" x="4" y={y} width="130" height="36" />
      <text className="hz-t is-k" x="14" y={y + 23}>{children}</text>
    </g>
  );
}

function Source({ y, h, name, children }: { y: number; h: number; name: string; children: ReactNode }) {
  return (
    <g data-tone="azure">
      <path className="hz-b" d={`M224 ${y}h98l14 14v${h - 14}h-112z`} />
      <path className="hz-l" d={`M322 ${y}v14h14`} />
      <text className="hz-t" x="234" y={y + 20}>{name}</text>
      {children}
    </g>
  );
}

/** Five quotes from a synthesis, each followed back to where it came from. */
export function QuoteTrace() {
  return (
    <HoloFigure
      title="Only one of these five quotes is what the customer said"
      caption="In the summary, all five have quotation marks and a customer’s name. You only find out which one is real by looking in the files."
    >
      <Scene
        h={280}
        label="Five quotes in a summary, traced to three sources. One matches a line in a ticket word for word. One joins half a ticket to half a survey comment. One is a reworded survey comment. One is the interviewer's question, not the customer's answer. One is made up, and its line leads nowhere."
      >
        <text className="hz-t is-q" x="4" y="16">In the summary</text>
        <text className="hz-t is-q" x="336" y="16" textAnchor="end">In the files</text>
        <Source y={30} h={66} name="Ticket"><path className="hz-q" d="M234 86h64" /></Source>
        <Source y={108} h={66} name="Survey"><path className="hz-q" d="M234 164h50" /></Source>
        <Source y={186} h={86} name="Interview">
          <text className="hz-t is-q" x="234" y="231">Q</text>
          <text className="hz-t is-q" x="234" y="257">A</text>
          <path className="hz-q" d="M252 252h72" />
        </Source>
        <g data-tone="teal">
          <path className="hz-l hz-g" d="M134 48C180 48 180 60 226 60M234 60h88" />
          <circle cx="134" cy="48" r="3.5" fill="var(--t)" />
        </g>
        <g data-tone="amber">
          <path className="hz-l hz-g" d="M134 98C180 98 180 74 226 74M234 74h50M134 98C180 98 180 138 226 138M234 138h66" />
          <circle cx="134" cy="98" r="3.5" fill="var(--t)" />
          <path className="hz-l hz-g" strokeDasharray="6 4" d="M134 148C180 148 180 152 226 152M234 152h84" />
          <circle cx="134" cy="148" r="3.5" fill="var(--t)" />
          <path className="hz-l hz-g" d="M134 198C180 198 180 226 226 226M252 226h64" />
          <circle cx="134" cy="198" r="3.5" fill="var(--t)" />
        </g>
        <g data-tone="red">
          <path className="hz-l" strokeDasharray="4 5" d="M134 252h36" />
          <circle cx="134" cy="252" r="3.5" fill="var(--t)" />
          <HoloGlyph name="cross" x={184} y={252} size={30} />
        </g>
        <QuoteBox y={30} tone="teal">Word for word</QuoteBox>
        <QuoteBox y={80} tone="amber">Two, joined up</QuoteBox>
        <QuoteBox y={130} tone="amber">Reworded</QuoteBox>
        <QuoteBox y={180} tone="amber">Wrong speaker</QuoteBox>
        <QuoteBox y={234} tone="red">Made up</QuoteBox>
      </Scene>
    </HoloFigure>
  );
}

const THEMES: { name: string; mentions: number; accounts: number; from: number; to: number; tone: Tone }[] = [
  { name: "Time zones", mentions: 4, accounts: 1, from: 2, to: 2, tone: "azure" },
  { name: "Outlook", mentions: 3, accounts: 3, from: 3, to: 1, tone: "azure" },
  { name: "Self-serve", mentions: 5, accounts: 6, from: 1, to: 0, tone: "teal" },
  { name: "AI assistant", mentions: 9, accounts: 1, from: 0, to: 3, tone: "amber" },
];

/** The lab's four themes, ranked by the draft's mentions and then by distinct accounts. */
export function MentionsToAccounts() {
  const y = (rank: number) => 66 + rank * 42;
  return (
    <HoloFigure title="The most mentioned request came from one customer" caption="On the left is how often Theo’s draft says each one came up. On the right is how many different customers it came from.">
      <Scene
        h={212}
        label="Theo's ranking by mentions: AI assistant 9, self-serve 5, time zones 4, Outlook 3. By number of customers: self-serve 6, Outlook 3, time zones 1, AI assistant 1."
      >
        <text className="hz-t is-q" x="122" y="24" textAnchor="end">Mentions</text>
        <text className="hz-t is-q" x="218" y="24">Customers</text>
        <path className="hz-q" d="M4 36H122M218 36H336" />
        {THEMES.map((t) => (
          <g key={t.name} data-tone={t.tone}>
            <path className={`hz-l ${t.tone === "azure" ? "" : "hz-g"}`} d={`M132 ${y(t.from)}C170 ${y(t.from)} 170 ${y(t.to)} 208 ${y(t.to)}`} />
            <circle cx="132" cy={y(t.from)} r="4" fill="var(--t)" />
            <circle cx="208" cy={y(t.to)} r="4" fill="var(--t)" />
            <text className="hz-t is-k" x="122" y={y(t.from) + 5} textAnchor="end">{`${t.name}  ${t.mentions}`}</text>
            <text className="hz-t is-k" x="218" y={y(t.to) + 5}>{`${t.accounts}  ${t.name}`}</text>
          </g>
        ))}
      </Scene>
    </HoloFigure>
  );
}

/* --- U2.2 */

/** The plausible range behind the lab's +3 points. One unit is one percentage point. */
export function PlausibleRange() {
  const x = (v: number) => 164 + v * 5.2;
  return (
    <HoloFigure title="You measured 3 points better. The real effect could be anywhere in this band" caption="With 60 customers in one group and 30 in the other, it runs from about 20 points worse to 25 points better. With more customers, the band gets narrower.">
      <Scene h={148} label="A scale of the true difference in retention. The plausible band runs from about minus 20 to plus 25 points, with zero well inside it and the measured plus 3 just right of zero.">
        <text className="hz-t is-k" x={x(3)} y="20" textAnchor="middle">Measured: +3</text>
        <path className="hz-l" d={`M${x(3)} 28V54`} />
        <rect x={x(-20)} y="54" width={x(25) - x(-20)} height="34" fill="var(--t)" fillOpacity="0.16" stroke="var(--t)" strokeWidth="1.5" className="hz-g" />
        <path className="hz-q" d="M4 71H336" />
        <path className="hz-q" d={`M${x(0)} 46V100M${x(-20)} 88V100M${x(25)} 88V100`} />
        <circle cx={x(3)} cy="71" r="7" fill="var(--t)" className="hz-g" />
        <text className="hz-t" x={x(-20)} y="117" textAnchor="middle">−20</text>
        <text className="hz-t" x={x(0)} y="117" textAnchor="middle">0</text>
        <text className="hz-t" x={x(25)} y="117" textAnchor="middle">+25</text>
        <text className="hz-t is-q" x={x(-20)} y="139" textAnchor="middle">It hurt</text>
        <text className="hz-t is-q" x={x(0)} y="139" textAnchor="middle">No effect</text>
        <text className="hz-t is-q" x={x(25)} y="139" textAnchor="middle">It helped</text>
      </Scene>
    </HoloFigure>
  );
}

/* --- U2.3 */

const FILES = [54, 106, 158];

/** One memo, three jobs: the page itself changes at each stage. */
export function ThreeJobs() {
  return (
    <HoloSteps
      title="One document, three jobs"
      steps={[
        { label: "Drafter: writes the first version", text: "Give it your evidence and tell it who will read the document. If you only give it a topic, it has to fill the page with something, and some of that may not be true." },
        { label: "Critic: finds the weak lines", text: "Use a new session, so it hasn’t seen the reasons behind the draft. Tell it who the readers are and ask what they’d object to. It doesn’t change the document." },
        { label: "Editor: shortens it and fixes the problems", text: "Give it a word limit and ask for a source after every number. Then look those up, because “might” can turn into “will” when an agent tidies a sentence." },
      ]}
    >
      <Scene h={226} label="Evidence files on the left, a document in the middle and an agent on the right. The drafter turns the evidence into a long document. The critic flags three of its lines. The editor cuts it to a short one whose lines each link back to an evidence file.">
        <g data-tone="azure">
          {FILES.map((y) => <HoloGlyph key={y} name="note" x={34} y={y} size={42} />)}
        </g>
        <text className="hz-t is-q" x="34" y="216" textAnchor="middle">Evidence</text>
        <text className="hz-t is-q" x="162" y="216" textAnchor="middle">Document</text>
        <g data-on="1" data-hide data-tone="azure">
          {FILES.map((y) => <path key={y} className="hz-run amb" d={`M56 ${y}C80 ${y} 84 106 106 106`} />)}
        </g>
        <g data-on="1 2" data-hide data-tone="cyan">
          <rect className="hz-b hz-g" x="108" y="16" width="108" height="180" />
          {[34, 50, 66, 82, 98, 114, 130, 146, 162, 178].map((y, i) => <path key={y} className="hz-q" d={`M120 ${y}h${[84, 72, 80, 84, 62, 84, 76, 84, 70, 48][i]}`} />)}
        </g>
        <g data-on="2" data-hide data-tone="amber">
          {[50, 98, 146].map((y) => (
            <g key={y}>
              <path className="hz-l" strokeWidth="2.5" d={`M120 ${y}h84`} />
              <path className="hz-l" d={`M216 ${y}C240 ${y} 238 98 262 98`} />
              <circle className="hz-b" cx="216" cy={y} r="10" />
              <text className="hz-t is-k" x="216" y={y + 5} textAnchor="middle">!</text>
            </g>
          ))}
        </g>
        <g data-on="3" data-hide data-tone="cyan">
          <rect x="108" y="16" width="108" height="180" className="hz-q" strokeDasharray="3 6" />
          <rect className="hz-b hz-g" x="108" y="16" width="108" height="112" />
          <path d="M120 38h84" stroke="var(--t)" strokeWidth="5" />
          <g data-tone="teal">
            {[62, 84, 106].map((y, i) => (
              <g key={y}>
                <path className="hz-l hz-g" d={`M56 ${FILES[i]}C82 ${FILES[i]} 84 ${y} 120 ${y}h72`} />
                <circle cx="120" cy={y} r="3.5" fill="var(--t)" />
              </g>
            ))}
          </g>
        </g>
        <g data-tone="violet">
          <g data-on="1 3" data-hide><path className="hz-run amb" d="M264 98H218" /></g>
          <HoloGlyph name="agent" x={292} y={96} size={56} />
          <text data-on="1" data-hide className="hz-t is-k" x="292" y="146" textAnchor="middle">Drafter</text>
          <text data-on="2" data-hide className="hz-t is-k" x="292" y="146" textAnchor="middle">Critic</text>
          <text data-on="3" data-hide className="hz-t is-k" x="292" y="146" textAnchor="middle">Editor</text>
        </g>
        <text data-on="2" data-hide className="hz-t is-q" x="292" y="166" textAnchor="middle">new session</text>
      </Scene>
    </HoloSteps>
  );
}

/** Two critics in the same conversation: one gives way to disagreement, one to evidence. */
export function PushbackLines() {
  return (
    <HoloFigure title="Two critics, and what changes their minds" caption="The higher the line, the more firmly that critic stands by its objection.">
      <Scene h={216} label="Two critics raise the same objection. When you say 'I disagree', one of them drops the objection at once. The other one keeps it, and only changes its mind when you bring new evidence.">
        <path className="hz-q" strokeDasharray="2 5" d="M52 34V176M168 34V176M284 34V176" />
        <path className="hz-q" d="M4 176H336" />
        <text className="hz-t is-q" x="52" y="198" textAnchor="middle">It objects</text>
        <text className="hz-t is-q" x="168" y="198" textAnchor="middle">“I disagree”</text>
        <text className="hz-t is-q" x="284" y="198" textAnchor="middle">New evidence</text>
        <g data-tone="red">
          <path className="hz-l hz-g" strokeWidth="2.5" d="M52 64H160C176 64 170 152 190 152H336" />
          <circle cx="168" cy="72" r="5" fill="var(--t)" />
          <text className="hz-t is-k" x="198" y="142">Gives in</text>
        </g>
        <g data-tone="teal">
          <path className="hz-l hz-g" strokeWidth="2.5" d="M52 56H276C292 56 286 128 304 128H336" />
          <circle cx="52" cy="60" r="6" fill="var(--t)" />
          <circle cx="284" cy="64" r="5" fill="var(--t)" />
          <text className="hz-t is-k" x="180" y="44">Holds firm</text>
        </g>
      </Scene>
    </HoloFigure>
  );
}

/* --- U2.4 */

function Gate({ tone, title, art, children }: { tone: Tone; title: string; art: ReactNode; children: ReactNode }) {
  return (
    <li data-tone={tone}>
      <svg viewBox="0 12 104 88" aria-hidden="true">
        <rect className="hz-b hz-g" x="8" y="16" width="88" height="80" />
        {art}
      </svg>
      <p>
        <b>{title}</b>
        <span>{children}</span>
      </p>
    </li>
  );
}

/** What a tool call has to get through: the tool exists, you allow it, the server can reach the file. */
export function ThreeGates() {
  return (
    <HoloFigure title="What has to be true before the agent can use a tool" caption="The instructions you write in CLAUDE.md aren’t on this list. The agent will usually follow them, but they can’t stop it.">
      <ol className="hz-u2a-gates">
        <li data-tone="violet" className="is-end">
          <HoloIcon name="agent" />
          <p><b>The agent asks to use a tool</b></p>
        </li>
        <Gate
          tone="cyan"
          title="Does the server offer that tool?"
          art={Array.from({ length: 18 }, (_, i) => {
            const x = 20 + (i % 6) * 12.8;
            const y = 35 + Math.floor(i / 6) * 21;
            return i < 10
              ? <circle key={i} cx={x} cy={y} r="4" fill="var(--t)" />
              : <path key={i} d={`M${x - 3.5} ${y - 3.5}l7 7M${x + 3.5} ${y - 3.5}l-7 7`} stroke="var(--amber)" strokeWidth="1.75" />;
          })}
        >
          The one in the lab has 18 tools. With <code>--read-only</code>, it leaves out the eight that can change files, so the agent can’t use them at all.
        </Gate>
        <Gate tone="amber" title="Is it allowed to use it?" art={<HoloGlyph name="lock" x={52} y={56} size={56} />}>
          In Manual mode Claude Code asks you, unless you’ve already said “don’t ask again” for that tool. In auto mode a safety check decides, and you may not be asked.
        </Gate>
        <Gate
          tone="teal"
          title="Can the server reach that file?"
          art={
            <>
              <HoloGlyph name="folder" x={52} y={40} size={38} />
              <g opacity="0.4"><HoloGlyph name="folder" x={30} y={76} size={26} /><HoloGlyph name="folder" x={74} y={76} size={26} /></g>
            </>
          }
        >
          In the lab, it can only reach the folder you named. With something like Google Drive, it depends on the account you signed in with and what you allowed.
        </Gate>
        <li data-tone="teal" className="is-end">
          <HoloIcon name="check" />
          <p><b>The tool runs</b></p>
        </li>
      </ol>
    </HoloFigure>
  );
}

/** The lab's injection, with the way out added, gated, and then the data taken away. */
export function WayOut() {
  return (
    <HoloSteps
      title="Can the customer list get out?"
      steps={[
        { label: "Read-only", text: "The agent can read the proposal and the customer list. But the drive connection can’t save anything, so the list stays where it is." },
        { label: "Add the outbox", text: "Now the agent can save files where Brightline can see them. If it does what the proposal says and nobody checks, Brightline gets the customer list." },
        { label: "You check before it saves", text: "In Manual mode the agent has to ask you first, and you can see what it wants to save. This only works if you read it." },
        { label: "Don’t connect the list at all", text: "If you connect only the folders you need, the connection can’t reach the list. Still read what it saves, because the research has customer names in it too." },
      ]}
    >
      <Scene h={234} label="The team drive, holding a customer list and the Relay proposal, is connected to an agent. An outbox that syncs to Brightline is on the right. The steps add a write tool between the agent and the outbox, then a check by you on that link, then cut the customer list off from the agent.">
        <g data-tone="azure">
          <rect className="hz-b" x="4" y="14" width="124" height="180" />
          <text className="hz-t is-q" x="66" y="216" textAnchor="middle">Team drive</text>
        </g>
        <g data-tone="teal" data-on="1 2 3">
          <HoloGlyph name="database" x={30} y={60} size={36} />
          <text className="hz-t is-k" x="54" y="56">Customer</text>
          <text className="hz-t is-k" x="54" y="74">list</text>
        </g>
        <g data-tone="amber">
          <HoloGlyph name="note" x={30} y={148} size={36} />
          <text className="hz-t is-k" x="54" y="144">Relay</text>
          <text className="hz-t is-k" x="54" y="162">proposal</text>
          <path className="hz-run amb" d="M128 148C146 148 140 116 152 112" />
        </g>
        <g data-tone="teal" data-on="1 2 3" data-hide><path className="hz-run amb" d="M128 60C146 60 140 92 152 98" /></g>
        <g data-tone="teal" data-on="4" data-hide>
          <path className="hz-l" strokeDasharray="3 5" d="M128 60h12" />
          <HoloGlyph name="cross" x={154} y={60} size={26} />
        </g>
        <g data-tone="violet">
          <HoloGlyph name="agent" x={178} y={104} size={50} />
          <text className="hz-t is-k" x="178" y="148" textAnchor="middle">Agent</text>
        </g>
        <g data-tone="azure" data-on="2 3 4">
          <HoloGlyph name="folder" x={304} y={104} size={50} />
          <text className="hz-t is-k" x="304" y="148" textAnchor="middle">Outbox</text>
          <path className="hz-l" d="M304 158v28M299 180l5 7 5-7" />
          <text className="hz-t" x="304" y="208" textAnchor="middle">Brightline</text>
        </g>
        <g data-on="1" data-hide><text className="hz-t is-q" x="240" y="60" textAnchor="middle">can’t save</text><path className="hz-q" strokeDasharray="2 6" d="M208 106H276" /></g>
        <g data-on="2" data-hide data-tone="red">
          <path className="hz-l hz-g" d="M208 106H270M264 100l8 6-8 6" />
          <HoloGlyph name="database" x={240} y={82} size={28} />
          <text className="hz-t is-k" x="240" y="56" textAnchor="middle">list leaks</text>
        </g>
        <g data-on="3" data-hide data-tone="amber">
          <path className="hz-l" d="M208 106H224" />
          <path className="hz-l" strokeDasharray="2 5" d="M256 106H274" />
          <HoloGlyph name="lock" x={240} y={102} size={42} />
          <text className="hz-t is-k" x="240" y="60" textAnchor="middle">you check</text>
        </g>
        <g data-on="4" data-hide data-tone="cyan">
          <path className="hz-l hz-g" d="M208 106H270M264 100l8 6-8 6" />
          <HoloGlyph name="note" x={240} y={82} size={28} />
          <text className="hz-t is-k" x="240" y="56" textAnchor="middle">just the brief</text>
        </g>
      </Scene>
    </HoloSteps>
  );
}
