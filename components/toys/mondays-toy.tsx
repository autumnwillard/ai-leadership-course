"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { LAST, mondays, THINGS, won, write, type ThingId } from "./mondays-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./mondays.css";

const ICON: Record<ThingId, HoloIconName> = { who: "people", steps: "flag", rule: "check", example: "copies", parking: "clock", guide: "book" };
const thing = (id: ThingId) => THINGS.find((t) => t.id === id)!;

/** One thing goes into the folder after each Monday, and the next message is written from what's there. */
export function MondaysToy() {
  const name = useId();
  const [folder, setFolder] = useState<ThingId[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const weeks = mondays(folder);
  const week = folder.length;
  const now = weeks[week];
  const win = won(folder);
  const over = week === LAST;
  const before = week ? write(week, folder.slice(0, -1)).minutes : 0;

  function go(next: ThingId[]) {
    setFolder(next);
    requestAnimationFrame(() => heading.current?.focus()); // the button that was pressed is gone
  }

  return (
    <Toy
      title="Five Mondays"
      goal={
        <>
          You run a food bank. Every Monday an agent writes your message to the volunteers, in a new session that only knows what&apos;s in your folder. You fix the message before you send it, and write down what you fixed. After each Monday you can put <b>one</b> thing in the folder. <b>Can you send the fifth message without changing a word?</b>
        </>
      }
      note="The food bank and its people are made up, and so are the minutes. A real agent makes different mistakes from week to week, and it can miss something in the folder."
    >
      <div className="mondays">
        <div>
          <article className="mondays-page" data-state={now.minutes ? "bad" : "good"} aria-labelledby={`${name}-h`}>
            <h4 id={`${name}-h`} ref={heading} tabIndex={-1}>Monday {week + 1}: the agent&apos;s message</h4>
            {now.lines.map((l) => (
              <div key={l.text} data-bad={l.bad ? true : undefined}>
                <p>{l.text}</p>
                {l.bad && (
                  <p className="mondays-why">
                    <HoloIcon name="warning" />
                    <span><b>You fix it: </b>{l.bad}</span>
                  </p>
                )}
              </div>
            ))}
          </article>
          <p role="status" className="toy-say">
            {week > 0 && `${thing(folder[week - 1]).after} `}
            {now.minutes ? `This Monday took ${now.minutes} ${now.minutes === 1 ? "minute" : "minutes"} to fix.` : "There's nothing to fix."}
            {week > 0 && before === now.minutes && now.minutes > 0 && " It would have taken just as long without what you added."}
          </p>
        </div>

        <div>
          <section className="mondays-folder" aria-labelledby={`${name}-f`}>
            <h4 id={`${name}-f`}><HoloIcon name="folder" /> In the folder</h4>
            {folder.length ? (
              <ul>
                {folder.map((id) => (
                  <li key={id}><HoloIcon name={ICON[id]} /><span><b>{thing(id).name}.</b> {thing(id).text}</span></li>
                ))}
              </ul>
            ) : (
              <p>Nothing yet.</p>
            )}
          </section>

          {!over && (
            <section className="mondays-pick" aria-labelledby={`${name}-p`}>
              <h4 id={`${name}-p`}>Add one thing, and go to Monday {week + 2}</h4>
              <ul>
                {THINGS.filter((t) => !folder.includes(t.id)).map((t) => (
                  <li key={t.id}>
                    <button type="button" onClick={() => go([...folder, t.id])}>
                      <HoloIcon name={ICON[t.id]} />
                      <span><b>{t.name}.</b> {t.text}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      <table className="mondays-log">
        <caption>Your log: what you fixed</caption>
        <thead><tr><th scope="col">Monday</th><th scope="col">Minutes</th><th scope="col">What you fixed</th></tr></thead>
        <tbody>
          {weeks.map((m, i) => (
            <tr key={i}>
              <th scope="row">{i + 1}</th>
              <td><i aria-hidden style={{ width: `${m.minutes * 2}px` }} />{m.minutes}</td>
              <td>
                {m.minutes === 0 && "Nothing"}
                {m.lines.filter((l) => l.fix).map((l, n) => {
                  const again = i > 0 && weeks[i - 1].lines.some((x) => x.fix?.id === l.fix!.id);
                  return <span key={l.fix!.id} data-again={again || undefined}>{n > 0 && "; "}{l.fix!.log}{again && <b> (again)</b>}</span>;
                })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {over && (
        <div className="toy-win" data-lost={!win || undefined}>
          {win ? (
            <p><b>You can send this one as it is.</b> The log showed you what to add, because each of these four fixes kept coming back until you did. The note about parking was only true for one week, and the guide to writing told the agent what it already knew.</p>
          ) : (
            <p><b>You still had to fix the fifth message.</b> Read the log again. Which fixes came back every week, and which did you only make once? Put in something for the ones that came back.</p>
          )}
          <Button size="sm" variant="secondary" onClick={() => go([])}>Start over</Button>
        </div>
      )}
    </Toy>
  );
}
