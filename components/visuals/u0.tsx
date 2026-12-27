import { getCourse, isLessonWritten } from "@/lib/content";
import { HoloFigure, type Tone } from "./holo";
import { HoloGlyph, HoloIcon, type HoloIconName } from "./icons";
import { HoloSteps } from "./steps";
import "./u0.css";

/* --- U0.1: where the words fit together */

const RINGS: { name: string; text: string; tone: Tone }[] = [
  { name: "Artificial intelligence", text: "The widest name. It covers any software that does something we'd normally need to think about, even playing chess.", tone: "azure" },
  { name: "Machine learning", text: "AI that learns from examples. A spam filter learns from emails that people marked as spam.", tone: "azure" },
  { name: "Generative AI", text: "Machine learning that makes something new, like a picture, a song or an email.", tone: "teal" },
  { name: "Language models", text: "Generative AI that works with words and code. ChatGPT, Claude and Gemini all run on one, and so do the agents in this course.", tone: "cyan" },
];

export function WordsNest() {
  return (
    <HoloFigure title="Four names, from the widest to the narrowest">
      <div className="hz-u0-nest">
        <svg viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true">
          {RINGS.map((r, i) => {
            const top = 14 + i * 100;
            const ry = (392 - top) / 2;
            const rx = 148 - i * 36;
            return (
              <g key={r.name} data-tone={r.tone}>
                <ellipse cx="150" cy={top + ry} rx={rx} ry={ry} className={`hz-l ${i === 3 ? "hz-g" : ""}`} style={{ fill: "var(--tg)", fillOpacity: i === 3 ? 0.5 : 0.09 }} />
                <path d={`M150 ${top}H300`} className="hz-l" strokeDasharray="2 5" />
              </g>
            );
          })}
        </svg>
        <ol>
          {RINGS.map((r) => (
            <li key={r.name} data-tone={r.tone}>
              <b>{r.name}</b>
              <span>{r.text}</span>
            </li>
          ))}
        </ol>
      </div>
    </HoloFigure>
  );
}

/* --- U0.1: chatbot and agent */

const C = { x: 206, y: 122, r: 88 };
const at = (deg: number, r = C.r) => [C.x + r * Math.cos((deg * Math.PI) / 180), C.y + r * Math.sin((deg * Math.PI) / 180)].map((n) => n.toFixed(1));
const arc = (from: number, to: number) => `M${at(from).join(" ")}A${C.r} ${C.r} 0 0 1 ${at(to).join(" ")}`;

function Arc({ from, to, on }: { from: number; to: number; on: string }) {
  const [x, y] = at(to);
  return (
    <>
      <path d={arc(from, to)} className="hz-q" />
      <g data-on={on} data-hide="" data-tone="cyan">
        <path d={arc(from, to)} className="hz-run amb hz-g" />
        <path d="M-9 -5L0 0L-9 5" className="hz-l" transform={`translate(${x} ${y}) rotate(${to + 90})`} />
      </g>
    </>
  );
}

export function ChatOrAgent() {
  return (
    <HoloSteps
      title="A chatbot answers. An agent does the work."
      steps={[
        { label: "You ask a chatbot", text: "“Which of our invoices are overdue?”" },
        { label: "It writes back", text: "It can't see your invoices, so it explains how you could find out. You still have to do it." },
        { label: "Ask an agent the same thing", text: "It has the same kind of AI inside, but it can also open files. It starts with your invoice folder." },
        { label: "It does the work", text: "It finds the due date on each invoice and makes a spreadsheet of the late ones." },
        { label: "It checks the result", text: "The total looks too high. It finds an invoice it counted twice, takes one out and adds it all up again." },
        { label: "It comes back to you", text: "You get a finished list. Look it over before you use it, because the agent can miss things too." },
      ]}
    >
      <svg viewBox="0 0 340 226" className="hz-u0-chat" role="img" aria-label="You are linked to an AI model. Around the model runs a loop that only an agent has: open files, use tools, check the result, and round again.">
        <path d="M70 122H166" className="hz-q" />
        <g data-on="1 3" data-hide="" data-tone="cyan" className="hz-g">
          <path d="M70 122H166" className="hz-run amb" />
          <path d="M158 117L167 122L158 127" className="hz-l" />
        </g>
        <g data-on="2 6" data-hide="" data-tone="teal" className="hz-g">
          <path d="M166 122H70" className="hz-run amb" />
          <path d="M78 117L69 122L78 127" className="hz-l" />
        </g>
        <g data-tone="azure">
          <HoloGlyph name="person" x={40} y={118} size={50} />
          <text x="40" y="166" textAnchor="middle" className="hz-t">You</text>
        </g>
        <g data-on="2" data-hide="" data-tone="teal"><HoloGlyph name="speech" x={92} y={92} size={36} /></g>
        <g data-on="6" data-hide="" data-tone="teal"><HoloGlyph name="note" x={92} y={92} size={36} /></g>
        <g data-tone="violet">
          <circle cx={C.x} cy={C.y} r="37" className="hz-b hz-g" />
          <HoloGlyph name="brain" x={C.x} y={C.y - 5} size={40} />
          <text x={C.x} y={C.y + 27} textAnchor="middle" className="hz-t is-k">AI</text>
        </g>
        <g data-on="3 4 5 6">
          <Arc from={-66} to={7} on="4" />
          <Arc from={63} to={115} on="5" />
          <Arc from={173} to={244} on="5" />
          <g data-tone="cyan">
            <g data-on="3 5 6"><HoloGlyph name="folder" x={C.x} y={C.y - C.r} size={38} /><text x={C.x + 27} y={C.y - C.r + 1} className="hz-t">Open files</text></g>
            <g data-on="4 5 6"><HoloGlyph name="tools" x={C.x + 78} y={C.y + 42} size={38} /><text x={C.x + 87} y={C.y + 82} textAnchor="middle" className="hz-t">Use tools</text></g>
            <g data-on="5 6"><HoloGlyph name="search" x={C.x - 78} y={C.y + 42} size={38} /><text x={C.x - 86} y={C.y + 82} textAnchor="middle" className="hz-t">Check</text></g>
          </g>
        </g>
      </svg>
    </HoloSteps>
  );
}

/* --- U0.1: four requests about one contract. They all read well; only two had what the AI needed. */

const ASKS: { ask: string; ok: boolean; why: string }[] = [
  { ask: "“Explain section 3 in plain words.”", ok: true, why: "Section 3 is in the pages you gave it." },
  { ask: "“Summarize what I pasted in one paragraph.”", ok: true, why: "It has the text, and it's good at making long things short." },
  { ask: "“What exactly does page 12 say?”", ok: false, why: "It never saw page 12. It might tell you so, or it might write something that sounds right." },
  { ask: "“Is this a good deal for us?”", ok: false, why: "It doesn't know your budget, or what you've been offered elsewhere." },
];

export function SameContract() {
  return (
    <HoloFigure title="You gave it the first five pages of a contract">
      <ul className="hz-u0-asks">
        {ASKS.map((a) => (
          <li key={a.ask} data-tone={a.ok ? "teal" : "amber"}>
            <HoloIcon name={a.ok ? "check" : "warning"} />
            <p>
              <span>{a.ask}</span>
              <b>{a.ok ? "Usually good" : "Check it"}</b>
              {a.why}
            </p>
          </li>
        ))}
      </ul>
    </HoloFigure>
  );
}

/* --- U0.1: the route through the course. Counts come from the content folder, so they stay true as lessons are added. */

const STOPS: { id: string; name: string; icon: HoloIconName; x: number; y: number; end?: boolean; text: string }[] = [
  { id: "use", name: "Use", icon: "tools", x: 62, y: 374, text: "Give an agent real work from your job, and check what it gives you back." },
  { id: "judge", name: "Judge", icon: "eye", x: 190, y: 308, text: "Work out whether an AI idea, tool or price is any good." },
  { id: "lead", name: "Lead", icon: "people", x: 80, y: 222, text: "Help your team start using AI, including the people who aren't keen." },
  { id: "engineering", name: "Engineering", icon: "code", x: 52, y: 130, text: "Pick this track if your team writes the code." },
  { id: "product", name: "Product", icon: "chart", x: 290, y: 170, end: true, text: "Pick this one if you decide what gets built." },
  { id: "capstone", name: "Capstones", icon: "flag", x: 140, y: 58, text: "Two bigger projects that use everything you've learned." },
];
const ROADS = [
  "M62 374C160 378 250 356 190 308",
  "M190 308C110 312 35 275 80 222",
  "M80 222C30 215 15 165 52 130",
  "M80 222C200 240 330 230 290 170",
  "M52 130C-20 100 20 45 140 58",
  "M290 170C365 130 330 50 140 58",
];

export async function CourseRoute() {
  const course = await getCourse();
  const stops = STOPS.map((s) => {
    const block = course.blocks.find((b) => b.id === s.id)!;
    const lessons = block.modules.flatMap((m) => course.moduleMap[m].lessons.map((l) => isLessonWritten(m, l.slug)));
    const ready = lessons.filter(Boolean).length;
    const tone: Tone = ready === lessons.length ? "teal" : ready ? "cyan" : "azure";
    return { ...s, ready, tone, status: ready ? `${ready} of ${lessons.length} ready` : "Being written" };
  });
  return (
    <HoloFigure title="Everyone takes the same road, then picks a track" caption="The counts are lessons you can open today. The rest are still being written.">
      <div className="hz-u0-route">
        <svg viewBox="0 -20 340 416" role="img" aria-label={`A route map. ${stops.map((s) => `${s.name}: ${s.status}`).join(". ")}.`}>
          <g className="hz-u0-floor">
            {[394, 355, 320, 288, 250, 216, 186, 160, 138, 118].map((y) => <path key={y} d={`M0 ${y}H340`} />)}
            {[-560, -400, -260, -140, -40, 60, 170, 280, 380, 480, 600, 740, 900].map((x) => <path key={x} d={`M${x} 394L${170 + (x - 170) * 0.2} 118`} />)}
          </g>
          {ROADS.map((d) => (
            <g key={d} data-tone="cyan">
              <path d={d} className="hz-u0-road" />
              <path d={d} className="hz-run amb" />
            </g>
          ))}
          {stops.map((s) => (
            <g key={s.id} data-tone={s.tone}>
              <ellipse cx={s.x} cy={s.y} rx="17" ry="6" className="hz-b hz-g" />
              <ellipse cx={s.x} cy={s.y} rx="8" ry="2.8" className="hz-l" />
              <path d={`M${s.x} ${s.y}V${s.y - 25}`} className="hz-l" strokeDasharray={s.ready ? undefined : "3 3"} />
              <HoloGlyph name={s.icon} x={s.x} y={s.y - 44} size={34} />
              <text x={s.end ? s.x - 25 : s.x + 27} y={s.y - 48} textAnchor={s.end ? "end" : "start"} className="hz-t is-k">{s.name}</text>
              <text x={s.end ? s.x - 25 : s.x + 27} y={s.y - 30} textAnchor={s.end ? "end" : "start"} className="hz-t">{s.status}</text>
            </g>
          ))}
        </svg>
        <dl>
          {stops.map((s) => (
            <div key={s.id} data-tone={s.tone}>
              <dt>{s.name}</dt>
              <dd>{s.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </HoloFigure>
  );
}

/* --- U0.2: five changes, and the line of an April plan each one affects */

const PLAN: { icon: HoloIconName; line: string; value: string; now: string }[] = [
  { icon: "brain", line: "Model", value: "use the best one", now: "The best one keeps changing" },
  { icon: "money", line: "Budget", value: "April's prices", now: "Prices have moved since" },
  { icon: "lock", line: "Access", value: "sign up and start", now: "You may need approval" },
  { icon: "eye", line: "Review", value: "same as always", now: "There's more to check" },
  { icon: "flag", line: "Rules and safety", value: "sort out later", now: "Some rules already apply" },
];

export function PlanMarkup() {
  return (
    <HoloSteps
      title="What changed for each line of the plan"
      steps={[
        { label: "New models keep coming out", text: "In September and October, four labs released new models: Anthropic, OpenAI, Meta and Google. By late December, Anthropic and OpenAI had already replaced some of theirs. So the best model in April probably isn't the best one now, and the one you pick today may not be for long." },
        { label: "Most prices fell, but not all of them", text: "AI use is billed by the token, a small chunk of text. In September, OpenAI and Anthropic both cut prices on the same day. Google launched a model at a temporary price that was set to double after November 30. Your bill also depends on how much text the assistant reads, so a lower price doesn't always mean a smaller bill." },
        { label: "Some models aren't open to everyone", text: "Anthropic offers the less restricted version of its top model only to organizations that have been verified. Google gave one new model to security teams about two weeks before other customers. In June, a top Anthropic model was suspended for nearly three weeks after a US government order. OpenAI cancelled a model after safety testing." },
        { label: "Agents write more, and people have to check it", text: "On GitHub, a site where teams store and review code, 17% of proposed changes started as an agent's draft in March. By September it was more than 40%. In one study of companies using agents, people proposed about a third more changes, and each one took 56% longer to get through review." },
        { label: "Some rules can't wait", text: <>The EU now requires AI-made content to be marked. For new AI products, that started on August 2, 2026. Products that were already on sale got until <b>December 2, 2026</b>. Its rules for high-risk uses, such as hiring, were pushed back to December 2027 and August 2028. Safety can&apos;t wait either: at one company, a coding agent published a secret key by mistake, and an outsider used it to download saved samples of what customers had typed.</> },
      ]}
    >
      <div className="hz-u0-plan">
        <p>Our AI plan, April 2026</p>
        <ol>
          {PLAN.map((p, i) => {
            const since = [1, 2, 3, 4, 5].slice(i).join(" ");
            return (
              <li key={p.line}>
                <i aria-hidden="true" className="hz-u0-now" data-on={i + 1} data-hide="" />
                <HoloIcon name={p.icon} />
                <p>
                  <b>{p.line}:</b>{" "}
                  <span className="hz-u0-was">
                    {p.value}
                    <i aria-hidden="true" data-on={since} data-hide="" />
                  </span>
                </p>
                <p data-tone="amber" data-on={since} data-hide="" className="hz-u0-fix">{p.now}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </HoloSteps>
  );
}

/* --- U0.4: one booking in 50 goes missing */

const LOST = 33;
const cell = (i: number) => ({ x: (i % 5) * 22, y: Math.floor(i / 5) * 16 });

export function LostBooking() {
  const lost = cell(LOST);
  return (
    <HoloFigure title="50 bookings are copied to Outlook, and 49 arrive" caption="Each small box is one booking. Larkspur doesn't show an error when one goes missing. In Outlook, that time just looks free.">
      <svg viewBox="0 0 340 256" className="hz-u0-sync" role="img" aria-label="Two calendars. The Larkspur calendar has 50 bookings. The copies travel to the Outlook calendar, which has 49 and one empty slot. The missing booking drops off on the way.">
        {["Larkspur", "Outlook"].map((name, k) => (
          <g key={name} transform={`translate(${k ? 212 : 8} 34)`} data-tone="cyan">
            <text x="60" y="-12" textAnchor="middle" className="hz-t is-k">{name}</text>
            <rect width="120" height="172" className="hz-b" />
            <path d="M0 0H120" className="hz-l" />
            {Array.from({ length: 50 }, (_, i) => {
              const { x, y } = cell(i);
              const gone = k === 1 && i === LOST;
              return gone ? null : <rect key={i} x={x + 8} y={y + 9} width="16" height="10" className="hz-u0-cell" data-tone={i === LOST ? "amber" : "teal"} />;
            })}
            {k === 1 && (
              <g data-tone="red">
                <rect x={lost.x + 7} y={lost.y + 8} width="18" height="12" className="hz-l hz-g" strokeDasharray="3 2" />
              </g>
            )}
          </g>
        ))}
        {/* The glow goes on the group: on a perfectly flat line alone, the filter has no area and hides it. */}
        <g data-tone="teal" className="hz-g">
          <path d="M134 82H200" className="hz-run amb" />
          <path d="M197 76L206 82L197 88" className="hz-l" />
        </g>
        <text x="170" y="58" textAnchor="middle" className="hz-t">copies</text>
        <g data-tone="red">
          <path d="M134 146C164 146 170 165 170 205" className="hz-l" strokeDasharray="4 5" />
          <rect x="160" y="208" width="20" height="13" className="hz-b hz-g" transform="rotate(-14 170 214)" />
          <text x="170" y="246" textAnchor="middle" className="hz-t is-k">1 lost on the way</text>
        </g>
      </svg>
    </HoloFigure>
  );
}
