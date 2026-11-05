import { CalendarClock, Star } from "lucide-react";
import { LEVELS, type Level } from "@/lib/mastery";

// Static class names so Tailwind sees them.
const FILL: Record<Level, string> = {
  0: "bg-mastery-0",
  1: "bg-mastery-1",
  2: "bg-mastery-2",
  3: "bg-mastery-3",
  4: "bg-mastery-4",
};

/** Four pips, filled up to the level (DESIGN §2.4). Decorative; the label carries the meaning. */
export function MasteryPips({ level }: { level: Level }) {
  return (
    <span aria-hidden className="inline-flex shrink-0 items-center gap-[3px]">
      {[1, 2, 3, 4].map((n) => (
        <span
          key={n}
          className={`size-2 rounded-sm ${n <= level ? FILL[level] : "border border-mastery-0"}`}
        />
      ))}
    </span>
  );
}

/**
 * Mastery indicator (DESIGN §5.9): pips + word, plus a star for Mastered and a "Check due"
 * note when the level has decayed or a spaced check would lift it. Never color alone.
 */
export function MasteryIndicator({
  level,
  checkDue = false,
  variant = "full",
}: {
  level: Level;
  checkDue?: boolean;
  variant?: "full" | "chip";
}) {
  const label = LEVELS[level];
  const mastered = level === 4;
  const body = (
    <>
      <MasteryPips level={level} />
      <span className="sr-only">Mastery: </span>
      <span className={mastered ? "font-semibold text-mastery-4" : ""}>{label}</span>
      {mastered && <Star aria-hidden className="size-4 fill-current text-mastery-4" />}
    </>
  );
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      {variant === "chip" ? (
        <span
          className={`inline-flex items-center gap-2 rounded-sm px-2 py-0.5 text-ui ${mastered ? "bg-mastery-4-soft" : "bg-surface-2"}`}
        >
          {body}
        </span>
      ) : (
        <span className="inline-flex items-center gap-2 text-ui">{body}</span>
      )}
      {checkDue && (
        <span className="inline-flex items-center gap-1 text-caption text-warning">
          <CalendarClock aria-hidden className="size-4" /> Check due
        </span>
      )}
    </span>
  );
}
