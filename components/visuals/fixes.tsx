import { HoloFigure, type Tone } from "./holo";
import { HoloIcon, type HoloIconName } from "./icons";
import "./fixes.css";

const FIXES: { icon: HoloIconName; name: string; hire: string; ai: string; tone: Tone }[] = [
  { icon: "speech", name: "Tell it", hire: "“Ask how many staff they have before you quote a price.”", ai: "Add a line to its instructions.", tone: "cyan" },
  { icon: "book", name: "Let it look things up", hire: "Hand them the handbook.", ai: "Let it search your own pages before it answers.", tone: "cyan" },
  { icon: "plug", name: "Give it a tool", hire: "Give them a login to the customer system.", ai: "Connect it to a system it can open or use.", tone: "azure" },
  { icon: "brain", name: "Train it", hire: "Send them on a long course.", ai: "Change the model itself, using hundreds of examples.", tone: "violet" },
];

/** J1.2: the four fixes, next to what you'd do for a new hire. */
export function FourFixes() {
  return (
    <HoloFigure title="You can help an AI in the ways you'd help a new hire" caption="The bars are a rough guide to how much work each one is to set up and keep up to date.">
      <ol className="hz-fixes-four">
        {FIXES.map((f, i) => (
          <li key={f.name} data-tone={f.tone}>
            <HoloIcon name={f.icon} />
            <div>
              <b>{f.name}</b>
              <p>
                <span>New hire:</span> {f.hire}
              </p>
              <p>
                <span>AI:</span> {f.ai}
              </p>
            </div>
            <div className="hz-fixes-work" role="img" aria-label={`Work: ${i + 1} out of 4`}>
              <small>Work</small>
              {FIXES.map((_, n) => (
                <i key={n} className={n <= i ? "is-lit" : ""} />
              ))}
            </div>
          </li>
        ))}
      </ol>
    </HoloFigure>
  );
}

type Stop = { label: string; text: string; bad?: boolean };
const PATHS: { name: string; stops: Stop[]; fix: string }[] = [
  {
    name: "It found the wrong page",
    stops: [
      { label: "Question", text: "How do I download my client list?" },
      { label: "Wrong page", text: "Steps for the old version of the app", bad: true },
      { label: "Wrong answer", text: "Open the Tools menu", bad: true },
    ],
    fix: "Fix the search. Remove old pages, or add the one that's missing.",
  },
  {
    name: "It found the right page and misused it",
    stops: [
      { label: "Question", text: "Can we take cards in Canada?" },
      { label: "Right page", text: "Card payments, US only for now" },
      { label: "Wrong answer", text: "Yes! Turn them on", bad: true },
    ],
    fix: "Fix the instructions. Say what to do with a page like this.",
  },
];

/** J1.2: the two places a look-up can go wrong. */
export function WhereItWentWrong() {
  return (
    <HoloFigure title="The page it found tells you which part to fix">
      <div className="hz-fixes-paths">
        {PATHS.map((p) => (
          <div key={p.name}>
            <p className="hz-fixes-name">{p.name}</p>
            <ol>
              {p.stops.map((s) => (
                <li key={s.label} data-tone={s.bad ? "red" : "teal"}>
                  <HoloIcon name={s.bad ? "cross" : "check"} />
                  <p>
                    <b>{s.label}</b>
                    <span>{s.text}</span>
                  </p>
                </li>
              ))}
            </ol>
            <p className="hz-fixes-do">{p.fix}</p>
          </div>
        ))}
      </div>
    </HoloFigure>
  );
}
