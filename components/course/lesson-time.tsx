import { longTotal, shortTotal, type Time } from "@/lib/time";

/**
 * Times with every lab, and with only the ones that have a chat version. Both are in the markup, and
 * CSS shows one: "I can't run a terminal" is a browser setting the server doesn't know
 * (`html[data-labs="off"]`, lib/prefs.ts).
 */

/** One lesson: "12 min + 15 min lab". */
export function LessonTime({ time: { read, lab, chat } }: { time: Time }) {
  return (
    <span className="num">
      {read} min{lab > 0 && <span className={chat ? undefined : "labs-only"}> + {lab} min lab</span>}
    </span>
  );
}

/** A total: "1.9 h", or "11 hours" with `long`. */
export function TotalTime({ time: { read, lab, chat }, long = false }: { time: Time; long?: boolean }) {
  const f = long ? longTotal : shortTotal;
  if (lab === chat) return <span className={long ? undefined : "num"}>{f(read + lab)}</span>;
  return (
    <span className={long ? undefined : "num"}>
      <span className="labs-only">{f(read + lab)}</span>
      <span className="nolabs-only">{f(read + chat)}</span>
    </span>
  );
}
