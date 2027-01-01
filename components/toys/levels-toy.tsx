"use client";

import { useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { ACTIONS, LEVELS, runWeek, START, summary, wrong, type ActionId, type End, type Levels, type Week } from "./levels-model";
import { Segments, Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./levels.css";

const ICON: Record<ActionId, HoloIconName> = { answer: "speech", reminders: "clock", sync: "loop", message: "send", cancel: "cross", export: "people" };
const ENDS: Record<End, { name: string; tone: string; icon: HoloIconName }> = {
  late: { name: "Too late to take back", tone: "red", icon: "warning" },
  extra: { name: "Extra work", tone: "amber", icon: "person" },
  undone: { name: "Noticed and undone", tone: "teal", icon: "loop" },
  caught: { name: "Caught in time", tone: "teal", icon: "eye" },
  accepted: { name: "Wrong, but accepted", tone: "cyan", icon: "speech" },
};

export function LevelsToy() {
  const [levels, setLevels] = useState<Levels>(START);
  const [weeks, setWeeks] = useState(0);
  const [week, setWeek] = useState<Week | null>(null);
  const won = week?.won && ACTIONS.every((a) => week.levels[a.id] === levels[a.id]);

  return (
    <Toy
      title="Let customers use it for a week"
      goal={
        <>
          Every action starts at &ldquo;act and report&rdquo;, because Gwen wants the assistant to just do things. Try a week like that, then change the levels. <b>Can you get through a week with no wrong change that&apos;s too late to take back, and no extra work for customers?</b>
        </>
      }
      note="The numbers and the mistakes are invented."
    >
      <ul className="levels">
        {ACTIONS.map((a) => {
          const end = week?.ends[a.id];
          const look = end && ENDS[end.end];
          const old = week && week.levels[a.id] !== levels[a.id];
          return (
            <li key={a.id} style={{ "--at": LEVELS.findIndex((l) => l.value === levels[a.id]) } as CSSProperties}>
              <Segments
                label={
                  <>
                    <HoloIcon name={ICON[a.id]} />
                    {a.name}
                  </>
                }
                options={LEVELS}
                value={levels[a.id]}
                onChange={(v) => setLevels({ ...levels, [a.id]: v })}
              />
              {end && look ? (
                <div key={weeks} className="levels-end" data-tone={old ? undefined : look.tone} data-end={end.end}>
                  <HoloIcon name={look.icon} />
                  <div>
                    <p className="levels-end-h">
                      <b>{old ? `Last week: ${look.name.toLowerCase()}` : look.name}</b>
                      {end.end !== "extra" && (
                        <span className="levels-pips" aria-hidden="true">
                          {Array.from({ length: wrong(a) }, (_, i) => <i key={i} />)}
                        </span>
                      )}
                    </p>
                    <p>{end.text}</p>
                  </div>
                </div>
              ) : (
                <p className="levels-asks">
                  {a.asks} requests a week. The assistant gets {wrong(a)} wrong.
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <div className="levels-bar">
        <dl>
          <div data-tone={!week ? undefined : week.late ? "red" : "teal"}>
            <dt>{ENDS.late.name}</dt>
            <dd>{week ? week.late : "–"}</dd>
          </div>
          <div data-tone={!week ? undefined : week.extra ? "amber" : "teal"}>
            <dt>{ENDS.extra.name}</dt>
            <dd>{week ? week.extra : "–"}</dd>
          </div>
        </dl>
        <Button
          size="sm"
          onClick={() => {
            setWeek(runWeek(levels));
            setWeeks(weeks + 1);
          }}
        >
          {week ? "Run another week" : "Run the week"}
        </Button>
      </div>
      <p role="status" className="levels-say">{week && <><b>Week {weeks}.</b> {summary(week)}</>}</p>
      {won && (
        <p className="toy-win">
          <b>That&apos;s a good week.</b> The assistant still got 40 requests wrong, the same as before. But somebody saw each of the 10 wrong changes while there was still time to stop it or put it right. The other 30 were wrong answers, and asking for approval can&apos;t fix those.
        </p>
      )}
    </Toy>
  );
}
