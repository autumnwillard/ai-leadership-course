import { getCourse, isLessonWritten } from "@/lib/content";
import { HoloFigure, type Tone } from "./holo";
import { HoloGlyph, HoloIcon, type HoloIconName } from "./icons";
import { HoloSteps } from "./steps";
import "./u0.css";

/* --- U0.1: where the words fit together */

const RINGS: { name: string; text: string; tone: Tone }[] = [
  { name: "Artificial intelligence", text: "Software doing things that seem to take thinking. Even a chess program counts.", tone: "azure" },
  { name: "Machine learning", text: "Nobody writes the rules. It learns patterns from examples, like a spam filter does.", tone: "azure" },
  { name: "Generative AI", text: "It uses what it learned to make something new: pictures, music, writing.", tone: "teal" },
  { name: "Language models", text: "They make text and code. They're behind ChatGPT, Claude and Gemini, and they're what this course is about.", tone: "cyan" },
];

export function WordsNest() {
  return (
    <HoloFigure title="Each of these is one kind of the thing around it">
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
      title="A chatbot answers. An agent goes and does it."
      steps={[
        { label: "You ask a chatbot", text: "“Which of our invoices are overdue?”" },
        { label: "It answers, and that's it", text: "It can't see your invoices, so it explains how to work it out. The work is still yours." },
        { label: "Ask an agent the same thing", text: "It has the same kind of AI model inside. This time, the model can do things too. It starts by opening your invoice folder." },
        { label: "It uses tools", text: "It pulls out the due dates and builds a spreadsheet of the late ones." },
        { label: "It checks, and goes round again", text: "The total looks too high. It finds an invoice counted twice, fixes the list and adds it up again." },
        { label: "Then it comes back to you", text: "You get a finished list. You still look it over, because the agent decided for itself that it was done." },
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

/* --- U0.1: the jagged wall */

const TASKS: { text: string; ok: boolean }[] = [
  { text: "Explain a dense contract in plain words", ok: true },
  { text: "Quote that contract from memory, word for word", ok: false },
  { text: "Write a small working program", ok: true },
  { text: "Turn messy notes into a clear memo", ok: true },
  { text: "Say “I'm not sure” when it should", ok: false },
];

export function JaggedWall() {
  // The wall runs down the picture, passing to the right of what the model does well and to the left of what it doesn't.
  const pts = TASKS.flatMap(({ ok }, i) => {
    const y = i * 100;
    const [a, b, c] = ok ? [95, 90, 97] : [4, 10, 3];
    return [`${a} ${y + 5}`, `${b} ${y + 38 + (i % 2) * 14}`, `${c} ${y + 95}`];
  });
  const wall = `M${pts[0].split(" ")[0]} 0L${pts.join("L")}L${pts.at(-1)!.split(" ")[0]} 500`;
  return (
    <HoloFigure title="All five sound easy. The wall runs between them." caption="An illustration, not a measurement. The real wall moves with every new model, and nobody can hand you a map.">
      <div className="hz-u0-side" aria-hidden="true">
        <span data-tone="teal">Inside the wall</span>
        <span data-tone="amber">Outside it</span>
      </div>
      <div className="hz-u0-wall">
        <svg viewBox="0 0 100 500" preserveAspectRatio="none" aria-hidden="true">
          <path d={`${wall}H0V0Z`} style={{ fill: "rgb(55 220 192 / 0.09)" }} />
          <path d={wall} className="hz-l hz-g" />
        </svg>
        <ul>
          {TASKS.map((t) => (
            <li key={t.text} data-tone={t.ok ? "teal" : "amber"}>
              <HoloIcon name={t.ok ? "check" : "warning"} />
              <p>
                {t.text} <b>{t.ok ? "Usually good" : "Trips"}</b>
              </p>
            </li>
          ))}
        </ul>
      </div>
    </HoloFigure>
  );
}

/* --- U0.1: the route through the course. Counts come from the content folder, so they stay true as lessons are added. */

const STOPS: { id: string; name: string; icon: HoloIconName; x: number; y: number; end?: boolean; text: string }[] = [
  { id: "use", name: "Use", icon: "tools", x: 62, y: 374, text: "Hand real work to an agent, and get back something you'd put your name to." },
  { id: "judge", name: "Judge", icon: "eye", x: 190, y: 308, text: "Tell a good idea, tool or price from a shiny one." },
  { id: "lead", name: "Lead", icon: "people", x: 80, y: 222, text: "Bring a team with you, including the people who'd rather not." },
  { id: "engineering", name: "Engineering", icon: "code", x: 52, y: 130, text: "Pick this track if your team writes the code." },
  { id: "product", name: "Product", icon: "chart", x: 290, y: 170, end: true, text: "Pick this one if you decide what gets built." },
  { id: "capstone", name: "Capstones", icon: "flag", x: 140, y: 58, text: "Two bigger exercises that use all of it." },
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

/* --- U0.2: five patterns, and the line of a spring plan each one breaks */

const PLAN: { icon: HoloIconName; line: string; value: string; now: string }[] = [
  { icon: "brain", line: "Model", value: "the best one out there", now: "Best for a few weeks" },
  { icon: "money", line: "Budget", value: "at today's prices", now: "Prices move, and so does use" },
  { icon: "lock", line: "Access", value: "sign up and start", now: "May need approval, or vanish" },
  { icon: "eye", line: "Review", value: "same as always", now: "Agents send far more to check" },
  { icon: "flag", line: "Rules", value: "worry about it later", now: "Some already apply" },
];

export function PlanMarkup() {
  return (
    <HoloSteps
      title="What each pattern does to a plan from the spring"
      steps={[
        { label: "Launches every few weeks", text: "Between September and late October, four labs shipped new top or workhorse models, two of them within an hour of each other. By late December, two of those labs had replaced theirs again. One lab says in its own launch post that benchmark gaps are a weaker guide to real-world differences than they were." },
        { label: "Cheaper tokens at the workhorse tier", text: "Tokens are the small chunks of text that AI use is billed by. Two labs cut prices on the same day, and one introductory price was set to double after November 30. Cheaper tokens don't always mean a smaller bill, because agents can use a lot more of them. J4 covers this." },
        { label: "The gated top tier", text: "One lab offers its least restricted model only to verified organizations. Another gave its newest to cyber defenders about two weeks before anyone else. One top release was cancelled after safety testing, and one was suspended for nearly three weeks after a government directive." },
        { label: "Agents moved into everyday work", text: "GitHub reports that more than 40% of pull requests in September started as an agent's draft, and says the real share is probably higher. At one lab, agents produce so many code changes that the slow part is now the systems that store, build and test them." },
        { label: "Rules and risk caught up", text: <>The EU pushed its rules for high-risk AI, such as hiring or credit tools, back to December 2027 and August 2028. But the duty to mark AI-generated content has covered generative AI already on the EU market since <b>December 2, 2026</b>. Meanwhile, a coding agent leaked a credential (a digital key) that exposed customer data, and “Excessive Agency”, an agent with more power than its task needs, became a top-three risk for OWASP, a software security nonprofit.</> },
      ]}
    >
      <div className="hz-u0-plan">
        <p>Our AI plan, spring 2026</p>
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
    <HoloFigure title="Fifty bookings go out. Forty-nine arrive." caption="Nothing on screen says so. The stylist just sees a free slot, until the client walks in.">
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
