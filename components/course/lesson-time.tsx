import { longTotal, shortTotal, type Time } from "@/lib/time";

/**
 * Times with and without labs. Both versions are in the markup, and CSS shows one: "I can't run
 * labs" is a browser setting the server doesn't know (`html[data-labs="off"]`, lib/prefs.ts).
 */

/** One lesson: "12 min + 15 min lab". */
export function LessonTime({ time: { read, lab } }: { time: Time }) {
  return (
    <span className="num">
      {read} min{lab > 0 && <span className="labs-only"> + {lab} min lab</span>}
    </span>
  );
}

/** A total: "1.9 h", or "11 hours" with `long`. */
export function TotalTime({ time: { read, lab }, long = false }: { time: Time; long?: boolean }) {
  const f = long ? longTotal : shortTotal;
  if (!lab) return <span className={long ? undefined : "num"}>{f(read)}</span>;
  return (
    <span className={long ? undefined : "num"}>
      <span className="labs-only">{f(read + lab)}</span>
      <span className="nolabs-only">{f(read)}</span>
    </span>
  );
}
