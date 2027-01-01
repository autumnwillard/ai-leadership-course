import type { ReactNode } from "react";
import { queueAt, simulateQueue, DAY } from "@/components/toys/queue-model";
import { HoloFigure, Projector, type Tone } from "./holo";
import { HoloGlyph, HoloIcon, type HoloIconName } from "./icons";
import { HoloSteps } from "./steps";
import "./u2b.css";

// Figures for U2.7, U2.9, U2.1, J3.2 and L1.2.

/* ---------- U2.7: the parts of a SKILL.md */

const PARTS: { code: string; tone: Tone; head: string; note: ReactNode }[] = [
  { code: "---\nname: feedback-digest", tone: "azure", head: "The name", note: "Use lowercase letters, numbers and hyphens, and give the folder the same name. You can type /feedback-digest to run the skill." },
  {
    code: "description: Writes the weekly customer feedback digest for #product-feedback from ticket and NPS files. Use when asked for the feedback digest or weekly digest.\n---",
    tone: "cyan",
    head: "The description",
    note: "What the skill does and when to use it, in the words you'll type when you ask. The agent reads this to decide whether to open the skill.",
  },
  { code: "# Weekly feedback digest\nInput: the feedback folder in $ARGUMENTS.", tone: "azure", head: "The input", note: "Whatever you type after /feedback-digest replaces $ARGUMENTS, so you can give it a different folder each week." },
  { code: "1. Read every file in the folder. Count distinct accounts, not tickets or comments.\n2. ...", tone: "azure", head: "The steps and rules", note: "This is where your corrections go. Anthropic suggests staying under 500 lines, and a few dozen is typical." },
  { code: "5. Run bash scripts/check-quotes.sh <draft> <folder>. Fix anything NOT FOUND.\n\nSee example.md for a good digest.", tone: "teal", head: "Other files in the folder", note: "Here that's a script that checks the quotes, and an example of a good digest. The agent opens them when the instructions say to." },
];

export function SkillFile() {
  return (
    <HoloFigure title="What each part of the file is for" caption="This file is saved as .claude/skills/feedback-digest/SKILL.md. NPS files hold the survey comments.">
      <ol className="hz-u2b-file">
        {PARTS.map((p) => (
          <li key={p.head} data-tone={p.tone}>
            <code>{p.code}</code>
            <p>
              <b>{p.head}</b>
              <span>{p.note}</span>
            </p>
          </li>
        ))}
      </ol>
    </HoloFigure>
  );
}

/* ---------- U2.7: fix the draft every week, or fix the skill once */

const FRI = [44, 128, 212, 296];

function Page({ x, y, marks }: { x: number; y: number; marks: number }) {
  return (
    <g>
      <g data-tone={marks ? "azure" : "teal"}>
        <path className="hz-b" d={`M${x - 22} ${y - 30}h32l12 12v48h-44z`} />
        <path className="hz-l" d={`M${x + 10} ${y - 30}v12h12`} />
      </g>
      {marks ? (
        [0, 1, 2, 3].map((i) => (
          <g key={i} data-tone="amber">
            <path className={i < marks ? "hz-l hz-g" : "hz-q"} d={i < marks ? `M${x - 14} ${y - 11 + i * 10}l4 -4 4 4 4 -4 4 4 4 -4 4 4 4 -4` : `M${x - 14} ${y - 13 + i * 10}h28`} />
          </g>
        ))
      ) : (
        <path data-tone="teal" className="hz-l hz-g" d={`M${x - 11} ${y + 3}l8 8 14 -17`} />
      )}
    </g>
  );
}

export function FixItOnce() {
  return (
    <HoloFigure title="Correct the skill, and next Friday's draft starts out better" caption="Each amber squiggle is a correction you type. The first two Fridays are the ones from the lab. The other two are made up to show the idea.">
      <svg
        className="hz-u2b-mid"
        viewBox="0 0 340 338"
        role="img"
        aria-label="Two rows of four Fridays. Correcting only the draft: four corrections every Friday. Correcting the skill: four corrections on each of the first two Fridays, which go into a skill. On the third Friday there's one new correction, and it goes into the skill too. The fourth Friday's draft needs none."
      >
        <text className="hz-t is-k" data-tone="amber" x="22" y="18">Correct only the draft</text>
        {FRI.map((x) => <Page key={x} x={x} y={64} marks={4} />)}
        {FRI.slice(0, 3).map((x) => <path key={x} className="hz-q" d={`M${x + 28} 64h28m-5 -4l5 4 -5 4`} />)}
        {FRI.map((x, i) => <text key={x} className="hz-t is-q" x={x} y="116" textAnchor="middle">Fri {i + 1}</text>)}
        <path className="hz-q" strokeDasharray="2 6" d="M0 140H340" />

        <text className="hz-t is-k" data-tone="teal" x="22" y="172">Correct the skill too</text>
        {FRI.map((x, i) => <Page key={x} x={x} y={218} marks={[4, 4, 1, 0][i]} />)}
        {FRI.map((x, i) => <text key={x} className="hz-t is-q" x={x} y="270" textAnchor="middle">Fri {i + 1}</text>)}
        <g data-tone="amber">
          {[44, 128, 200].map((x) => (
            <g key={x}>
              <path className="hz-run amb" d={`M${x} 278V296`} />
              <path className="hz-l" d={`M${x - 5} 292l5 6 5 -6`} />
            </g>
          ))}
        </g>
        <g data-tone="teal">
          {[224, 296].map((x) => (
            <g key={x}>
              <path className="hz-run amb" d={`M${x} 298V280`} />
              <path className="hz-l" d={`M${x - 5} 284l5 -6 5 6`} />
            </g>
          ))}
          <rect className="hz-b hz-g" x="22" y="302" width="296" height="34" />
          <HoloGlyph name="book" x={132} y={319} size={26} />
          <text className="hz-t is-k" x="152" y="324">Your skill</text>
        </g>
      </svg>
    </HoloFigure>
  );
}

/* ---------- U2.9: what the agent holds, stage by stage */

function Item({ y, h, tone, a, b, x, pages = 1 }: { y: number; h: number; tone: Tone; a: string; b?: string; x: number; pages?: number }) {
  return (
    <g data-tone={tone}>
      {Array.from({ length: pages - 1 }, (_, i) => (
        <path key={i} className="hz-l" opacity={0.7} d={`M${x + 4 + i * 4} ${y + h + 4 + i * 4}h116v-${h}`} />
      ))}
      <rect className="hz-b" x={x} y={y} width="116" height={h} />
      <text className="hz-t is-k" x={x + 58} y={b ? y + h / 2 - 4 : y + h / 2 + 5} textAnchor="middle">{a}</text>
      {b && <text className="hz-t is-q" x={x + 58} y={y + h / 2 + 15} textAnchor="middle">{b}</text>}
    </g>
  );
}

const ITEMS = [
  { y: 112, h: 30, tone: "azure" as Tone, a: "Description" },
  { y: 160, h: 56, tone: "cyan" as Tone, a: "SKILL.md", b: "the steps" },
  { y: 234, h: 56, tone: "amber" as Tone, a: "Tone rules", b: "12 pages", pages: 4 },
];
const LOADED = ["1 2 3 4", "3 4", "4"];

export function SkillLoads() {
  return (
    <HoloSteps
      title="The agent opens only what the job needs"
      steps={[
        { label: "A session starts", text: "The agent has seen the skill's name and description, and nothing else from the folder. This happens every session." },
        { label: "You ask for something else", text: "Fixing a typo doesn't match the description, so the agent leaves the skill closed. It has only had to read a line or two." },
        { label: "You ask for a recap", text: "This matches the description, so the agent opens the rest of SKILL.md. Typing /meeting-followup does the same thing." },
        { label: "This one's going to a customer", text: "One of the steps says, “If the note is going to a customer, read customer-tone.md first.” So this time it opens those 12 pages as well." },
      ]}
    >
      <svg
        className="hz-u2b-mid"
        viewBox="0 0 340 312"
        role="img"
        aria-label="On the left, a skill folder holding a description, a SKILL.md file and 12 pages of tone rules. On the right, what the agent has read. The description is there from the start. SKILL.md crosses over when a request matches. The tone rules cross over only when a step asks for them."
      >
        <text className="hz-t" x="69" y="84" textAnchor="middle">The skill folder</text>
        <text className="hz-t" x="267" y="84" textAnchor="middle">The agent has read</text>
        <g data-tone="azure"><HoloGlyph name="folder" x={69} y={40} size={44} /></g>
        <g data-tone="violet"><HoloGlyph name="agent" x={311} y={40} size={44} /></g>
        {/* What you typed, as a bubble next to the agent. */}
        {([["2", "Fix this typo."], ["3", "Write the recap."], ["4", "…for a customer."]] as const).map(([on, say]) => (
          <g key={on} data-on={on} data-hide="" data-tone={on === "2" ? "azure" : "cyan"}>
            <path className="hz-b" d="M134 22h138v14l10 6 -10 6v8h-138z" />
            <text className="hz-t" x="203" y="44" textAnchor="middle">{say}</text>
          </g>
        ))}
        <path className="hz-q" d="M196 96h142v212h-142z" />
        <path className="hz-q" d="M0 96h142v212h-142z" />
        {ITEMS.map((it, i) => (
          <g key={it.a}>
            <Item {...it} x={8} />
            <rect className="hz-q" strokeDasharray="3 5" x="204" y={it.y} width="116" height={it.h} />
            <g data-on={LOADED[i]} data-hide="">
              <Item {...it} x={204} />
              <g data-tone={it.tone}>
                <path className="hz-run amb" d={`M${i === 2 ? 142 : 128} ${it.y + it.h / 2}H196`} />
                <path className="hz-l hz-g" d={`M190 ${it.y + it.h / 2 - 5}l7 5 -7 5`} />
              </g>
            </g>
          </g>
        ))}
      </svg>
    </HoloSteps>
  );
}

/* ---------- U2.9: open ground, a road, a rail */

const PATHS: { job: string; how: string; eg: string; tone: Tone; art: ReactNode }[] = [
  {
    job: "There are many good answers",
    how: "Say what matters to you, and let the agent decide the rest.",
    eg: "“Lead with whatever would change the reader's plans.”",
    tone: "teal",
    art: (
      <>
        <path className="hz-l" d="M4 0C4 70 22 100 30 140M116 0C116 70 98 100 90 140" />
        <path className="hz-run amb" d="M16 0C10 50 60 60 42 140M42 0C72 30 14 70 52 140M62 0C40 50 86 80 60 140M84 0C112 40 58 80 68 140M106 0C80 40 104 90 78 140" />
      </>
    ),
  },
  {
    job: "You want the same layout each time",
    how: "Give it a template to fill in.",
    eg: "The three headings in the follow-up note.",
    tone: "cyan",
    art: (
      <>
        <path className="hz-l" d="M30 0C36 30 46 90 46 140M90 0C84 30 74 90 74 140" />
        <path className="hz-run amb" d="M42 0C46 50 60 70 60 140M52 0C56 40 60 60 60 140M60 0V140M68 0C64 40 60 60 60 140M78 0C74 50 60 70 60 140" />
      </>
    ),
  },
  {
    job: "There's one right way to do it",
    how: "Give it a script to run.",
    eg: "check-followup.sh, which counts the words and checks the headings.",
    tone: "amber",
    art: (
      <>
        <path className="hz-q" d={Array.from({ length: 7 }, (_, i) => `M38 ${10 + i * 20}h44`).join("")} />
        <path className="hz-l hz-g" d="M46 0V140M74 0V140" />
        <path className="hz-run amb" d="M60 0V140" />
      </>
    ),
  },
];

export function PathWidths() {
  return (
    <HoloFigure title="Leave the agent less room when there are fewer right answers">
      <ol className="hz-u2b-path">
        {PATHS.map((p) => (
          <li key={p.job} data-tone={p.tone}>
            <div className="is-art">
              <svg viewBox="0 0 120 140" preserveAspectRatio="none" aria-hidden="true">{p.art}</svg>
            </div>
            <div className="is-say">
              <b>{p.job}</b>
              <p>{p.how}</p>
              <small>{p.eg}</small>
            </div>
          </li>
        ))}
      </ol>
    </HoloFigure>
  );
}

/* ---------- U2.9: test with and without */

function Sheet({ x, y, w = 60, lines, tone }: { x: number; y: number; w?: number; lines: number[]; tone: Tone }) {
  return (
    <g data-tone={tone}>
      <rect className="hz-b" x={x} y={y} width={w} height="58" />
      {lines.map((l, i) => <path key={i} className="hz-l" d={`M${x + 8} ${y + 11 + i * 9}h${l}`} />)}
    </g>
  );
}

const RESULTS: { icon: HoloIconName; tone: Tone; see: string; then: string }[] = [
  { icon: "check", tone: "teal", see: "The notes are better with the skill", then: "Keep it." },
  { icon: "cross", tone: "red", see: "You can't see a difference", then: "Delete it. The agent does just as well without it." },
  { icon: "loop", tone: "amber", see: "The skill got something wrong", then: "Fix it, then run all three again. A change that helps one can make another worse." },
];

export function WithAndWithout() {
  return (
    <HoloFigure title="Compare each note with and without the skill">
      <svg
        className="hz-u2b-mid"
        viewBox="0 0 340 270"
        role="img"
        aria-label="Three test meetings, an ordinary one, a messy one and one where nothing was decided, each run twice. Without the skill, the agent produces three long, uneven notes. With it, the agent produces three short notes in the same layout. Compare each pair."
      >
        {["Ordinary", "Messy", "Nothing"].map((t, i) => {
          const x = 142 + i * 82;
          return (
            <g key={t}>
              <text className="hz-t" x={x} y="18" textAnchor="middle">{t}</text>
              <text className="hz-t is-q" x={x} y="36" textAnchor="middle">{["meeting", "meeting", "decided"][i]}</text>
              <g data-tone="azure">
                <path className="hz-run amb" d={`M${x} 46V74`} />
                <path className="hz-l" d={`M${x - 5} 69l5 6 5 -6`} />
              </g>
              <Sheet x={x - 30} y={82} tone="azure" lines={[[44, 38, 44, 30, 42], [30, 44, 44, 40, 44], [44, 26, 40, 44, 18]][i]} />
              {/* the gap */}
              <g data-tone="cyan">
                <path className="hz-l hz-g" d={`M${x} 150V194M${x - 5} 156l5 -6 5 6M${x - 5} 188l5 6 5 -6`} />
              </g>
              <Sheet x={x - 30} y={204} tone="teal" lines={[[24, 40, 24, 34], [24, 40, 24, 34], [24, 14, 24, 14]][i]} />
            </g>
          );
        })}
        <g data-tone="violet"><HoloGlyph name="agent" x={36} y={98} size={40} /></g>
        <text className="hz-t" x="4" y="137">No skill</text>
        <text className="hz-t is-k" data-tone="cyan" x="4" y="177">Compare</text>
        <g data-tone="violet"><HoloGlyph name="agent" x={24} y={222} size={36} /></g>
        <g data-tone="teal"><HoloGlyph name="book" x={68} y={224} size={34} /></g>
        <text className="hz-t" x="4" y="261">With the skill</text>
      </svg>
      <ul className="hz-u2b-then">
        {RESULTS.map((r) => (
          <li key={r.see} data-tone={r.tone}>
            <HoloIcon name={r.icon} />
            <p>
              <span>{r.see}</span> <b>{r.then}</b>
            </p>
          </li>
        ))}
      </ul>
    </HoloFigure>
  );
}

/* ---------- U2.1: what's in the folder, and the loop that improves it */

const IN_FOLDER: { icon: HoloIconName; tone: Tone; name: string; file: string; asks: string; eg: string }[] = [
  { icon: "people", tone: "cyan", name: "The job and its readers", file: "CLAUDE.md", asks: "Who is this for, and what will they do with it?", eg: "“My director reads it before a 10 am meeting, to decide if she has to step in.”" },
  { icon: "check", tone: "cyan", name: "Two or three rules", file: "CLAUDE.md", asks: "What would I correct if somebody else did this?", eg: "“The first line says yes or no: does she need to act?”" },
  { icon: "flag", tone: "azure", name: "The steps", file: "steps.md", asks: "What do I start from, and what do I do with it?", eg: "“Sort the alerts into separate problems. One problem can set off many alerts.”" },
  { icon: "copies", tone: "azure", name: "One good example", file: "example.md", asks: "What does a good one look like?", eg: "The summary from a week that went well, with the private details taken out." },
  { icon: "note", tone: "amber", name: "A log", file: "log.md", asks: "What did I still have to fix?", eg: "“Took out a warning that no customer noticed.”" },
];

export function FolderParts() {
  return (
    <HoloFigure title="Each part of the folder answers a different question" caption="The examples are from a made-up engineering manager, who writes a summary every Monday of what broke the week before.">
      <ul className="hz-u2b-parts">
        {IN_FOLDER.map((p) => (
          <li key={p.name} data-tone={p.tone}>
            <HoloIcon name={p.icon} />
            <div>
              <p><b>{p.name}</b> <code>{p.file}</code></p>
              <p>{p.asks}</p>
              <p className="eg">{p.eg}</p>
            </div>
          </li>
        ))}
      </ul>
    </HoloFigure>
  );
}

function Node({ x, y, icon, tone, a, b }: { x: number; y: number; icon: HoloIconName; tone: Tone; a: string; b: string }) {
  return (
    <g data-tone={tone}>
      <circle className="hz-b hz-g" cx={x} cy={y} r="26" />
      <HoloGlyph name={icon} x={x} y={y} size={32} />
      <text className="hz-t" x={x} y={y + 45} textAnchor="middle">{a}</text>
      <text className="hz-t" x={x} y={y + 63} textAnchor="middle">{b}</text>
    </g>
  );
}

export function FolderLoop() {
  return (
    <HoloFigure title="When you fix the same thing twice, change the folder" caption="If you've only fixed it once, leave it in the log.">
      <svg
        className="hz-u2b-mid"
        viewBox="0 0 340 372"
        role="img"
        aria-label="A loop around your weekly-job folder. Do the job, log what you fixed, and when you've made the same fix twice, add a rule or change a step. Next week's job starts with it."
      >
        <Projector cx={170} cy={218} rx={56} beam={62} />
        <g data-tone="cyan" className="hz-float amb"><HoloGlyph name="folder" x={170} y={176} size={66} /></g>
        <text className="hz-t is-k" data-tone="cyan" x="170" y="254" textAnchor="middle">weekly-job</text>
        <g data-tone="azure">
          <path className="hz-run amb" d="M202 34Q284 42 288 116" />
          <path className="hz-l" d="M282 109l6 9 6 -9" />
          <path className="hz-run amb" d="M288 224Q284 294 206 300" />
          <path className="hz-l" d="M213 294l-9 6 9 6" />
          <path className="hz-run amb" d="M136 300Q56 294 52 228" />
          <path className="hz-l" d="M46 234l6 -9 6 9" />
          <path className="hz-run amb" d="M52 118Q56 42 136 34" />
          <path className="hz-l" d="M129 28l9 6 -9 6" />
        </g>
        <Node x={170} y={32} icon="agent" tone="violet" a="Do this" b="week's job" />
        <Node x={288} y={150} icon="note" tone="azure" a="Log what" b="you fixed" />
        <Node x={170} y={300} icon="loop" tone="amber" a="Same fix" b="twice?" />
        <Node x={52} y={150} icon="book" tone="teal" a="Add a rule or" b="fix a step" />
      </svg>
    </HoloFigure>
  );
}

/* ---------- J3.2: one mark per test ticket. Counts come from the scenario's percentages. */

const TYPES = [
  { name: "How-to and setup", n: 92, ok: 85, wrong: 1, say: "92% good enough, 1% wrong", go: true },
  { name: "Billing and refunds", n: 44, ok: 27, wrong: 6, say: "61% good enough, 14% wrong" },
  { name: "Sync bugs", n: 48, ok: 23, wrong: 11, say: "48% good enough, 23% wrong" },
  { name: "Other", n: 16, ok: 9, wrong: 2, say: "56% good enough, 12% wrong" },
];

export function ByType() {
  return (
    <HoloFigure title="72% overall, but only how-to replies did well" caption="Each mark is one of the 200 past tickets. The team's target was 70% good enough to send.">
      <p className="hz-u2b-key" aria-hidden="true">
        <span><i className="is-ok" /> good enough to send</span>
        <span><i /> needs edits</span>
        <span><i className="is-no" /> wrong</span>
      </p>
      <ul className="hz-u2b-types">
        {TYPES.map((t) => (
          <li key={t.name} data-tone={t.go ? "teal" : "amber"}>
            <p>
              <b>{t.name}</b>
              <span>{t.say}</span>
              <em>{t.go ? "Start here" : "Not yet"}</em>
            </p>
            <div aria-hidden="true">
              {Array.from({ length: t.n }, (_, i) => <i key={i} className={i < t.ok ? "is-ok" : i >= t.n - t.wrong ? "is-no" : ""} />)}
            </div>
          </li>
        ))}
      </ul>
    </HoloFigure>
  );
}

/* ---------- L1.2: the toy's three days, drawn as roads. Numbers come from the toy's own model. */

const dots = (n: number, x: number, y: number, cols: number, dir: 1 | -1) =>
  Array.from({ length: n }, (_, i) => <rect key={i} x={x + dir * Math.floor(i / 5) * 9} y={y + (i % 5) * 9} width="6" height="6" />).slice(0, cols * 5);

function Road({ agents, lane }: { agents: number; lane: boolean }) {
  const s = queueAt(simulateQueue(agents, 20, lane), DAY);
  return (
    <svg viewBox="0 0 340 102" role="img" aria-label={`${s.waiting} drafts waiting before the bridge, ${s.shipped.length} shipped beyond it.`}>
      {/* a wide road, the bridge, and the far side */}
      <g data-tone="azure">
        <path className="hz-l" d={lane ? "M0 24H112Q124 24 128 16T144 6H196Q208 6 212 14T228 24H340M0 90H112L140 68H200L228 90H340M126 38H214L200 48H140Z" : "M0 24H112L140 47H200L228 24H340M0 90H112L140 67H200L228 90H340"} />
      </g>
      <g fill="var(--amber)">{dots(s.waiting, 118, s.waiting < 5 ? 55 : 36, 14, -1)}</g>
      <g fill="var(--teal)">{dots(s.shipped.length, 222, 36, 14, 1)}</g>
      <g data-tone="cyan">
        <path className="hz-run amb" d="M132 58H210" />
      </g>
      {lane && <g data-tone="teal"><path className="hz-run amb" d="M122 31Q132 28 138 24T150 22H190Q200 22 206 26T218 31" /></g>}
      <g data-tone="cyan">
        <HoloGlyph name="person" x={156} y={86} size={24} />
        <text className="hz-t is-k" x="172" y="92">you</text>
      </g>
      <g data-tone="violet">
        {Array.from({ length: agents }, (_, i) => {
          const y = 57 + (i - (agents - 1) / 2) * 21;
          return (
            <g key={i}>
              <HoloGlyph name="agent" x={13} y={y} size={20} />
              <path className="hz-run amb" d={`M30 ${y}H62`} />
            </g>
          );
        })}
      </g>
    </svg>
  );
}

export function Bridge() {
  const days = [
    { agents: 2, lane: false, head: "2 agents", tone: "azure" as Tone },
    { agents: 3, lane: false, head: "3 agents", tone: "amber" as Tone },
    { agents: 3, lane: true, head: "3 agents, small drafts skip you", tone: "teal" as Tone },
  ];
  return (
    <HoloFigure
      title="A third agent makes the pile bigger. Letting small drafts skip you clears it."
      caption="These are the results from the toy when you spend 20 minutes on each draft. In the last one, small, easy-to-undo drafts go around the bridge."
    >
      <ol className="hz-u2b-roads">
        {days.map((d) => {
          const s = queueAt(simulateQueue(d.agents, 20, d.lane), DAY);
          return (
            <li key={d.head} data-tone={d.tone}>
              <p>
                <b>{d.head}</b>
                <span><strong>{s.waiting}</strong> waiting</span>
                <span><strong>{s.shipped.length}</strong> shipped</span>
              </p>
              <Road agents={d.agents} lane={d.lane} />
            </li>
          );
        })}
      </ol>
    </HoloFigure>
  );
}
