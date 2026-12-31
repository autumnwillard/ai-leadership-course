import { HoloFigure, type Tone } from "./holo";
import { HoloIcon, type HoloIconName } from "./icons";
import "./accounts.css";

const ACCOUNTS: { icon: HoloIconName; name: string; tone: Tone; rows: [string, string][] }[] = [
  {
    icon: "person",
    name: "A personal account",
    tone: "amber",
    rows: [
      ["Who agreed to the terms?", "Nina, by signing up"],
      ["Can the AI company learn from it?", "Often yes, depending on a setting"],
      ["Who can find it or delete it?", "Nina. Larkspur can't"],
    ],
  },
  {
    icon: "people",
    name: "The company's account",
    tone: "teal",
    rows: [
      ["Who agreed to the terms?", "Larkspur, in a contract"],
      ["Can the AI company learn from it?", "Usually not, unless Larkspur agrees"],
      ["Who can find it or delete it?", "Whoever runs it at Larkspur, within what the contract allows"],
    ],
  },
];

/** J5.3: the same paste into two kinds of account. */
export function TwoAccounts() {
  return (
    <HoloFigure title="The same tool can treat the same file differently" caption="A paid personal account is still a personal account. A company account still has to be approved for this kind of data.">
      <div className="hz-accounts">
        <p className="hz-accounts-top" data-tone="cyan">
          <HoloIcon name="note" /> The same patient list
        </p>
        <div className="hz-row">
          {ACCOUNTS.map((a) => (
            <section key={a.name} className="hz-card" data-tone={a.tone} aria-label={a.name}>
              <HoloIcon name={a.icon} />
              <b>{a.name}</b>
              <dl>
                {a.rows.map(([q, s]) => (
                  <div key={q}>
                    <dt>{q}</dt>
                    <dd>{s}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </HoloFigure>
  );
}
