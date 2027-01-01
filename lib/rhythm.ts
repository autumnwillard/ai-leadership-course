/**
 * Weekly rhythm (SPEC §4.4): this week's activity as a waveform, one spike per active day.
 * Pure, so the server can draw it and tests can check it. No streaks: a quiet day is just a
 * low stretch of line.
 *
 * Activity is the `activity` table: one row per local day with a count of learning actions
 * (steps completed, checks answered, labs reflected on, cards reviewed, and a yes to home's weekly
 * question about the learner's own job).
 */

/** The weekly goal, in active days. A rhythm, not a streak. */
export const RHYTHM_GOAL = 4;

export type ActivityRow = { date: string; items: number };
export type RhythmDay = { date: string; label: string; long: string; items: number; today: boolean; future: boolean };

const LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const ymd = (d: Date) => d.toLocaleDateString("en-CA"); // YYYY-MM-DD, local time (as bumpActivity writes it)

/** Monday-to-Sunday of the week containing `now`, with each day's activity. */
export function weekDays(rows: ActivityRow[], now: Date): RhythmDay[] {
  const byDate = new Map(rows.map((r) => [r.date, r.items]));
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const todayKey = ymd(now);
  return LABELS.map((label, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    const date = ymd(d);
    return { date, label, long: LONG[i], items: byDate.get(date) ?? 0, today: date === todayKey, future: date > todayKey };
  });
}

export type Wave = {
  width: number;
  height: number;
  baseline: number;
  /** The trace from Monday to the end of today. */
  d: string;
  /** The rest of the week, still to come: drawn as a dashed baseline, not as recorded zeros. */
  future: string | null;
  /** The rider's path: the trace up to today's resting point (today's peak, or its ripple). Same geometry as `d`. */
  rider: string;
  points: [number, number][];
  /** Where each day sits on the x axis. */
  xs: number[];
  /** Spike tip per day (null on quiet days), for the value labels. */
  peaks: ([number, number] | null)[];
  /** How far along the trace today's resting point is, 0–1. */
  todayAt: number;
};

const r2 = (n: number) => Math.round(n * 100) / 100;
const toPath = (pts: [number, number][]) => "M" + pts.map(([x, y]) => `${x} ${y}`).join("L");
const lengthOf = (pts: [number, number][]) => pts.slice(1).reduce((L, p, i) => L + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

/**
 * The waveform: flat baseline, an ECG-like spike on each active day sized by its activity,
 * a small ripple on quiet past days, and nothing recorded yet for days still to come.
 */
export function wave(days: RhythmDay[], width = 300, height = 118): Wave {
  const base = 78, x0 = 22, dx = (width - 44) / 6;
  const max = Math.max(6, ...days.map((d) => d.items));
  const pts: [number, number][] = [[4, base]];
  const xs: number[] = [];
  const peaks: ([number, number] | null)[] = [];
  let rest = -1;
  days.forEach((day, i) => {
    const x = x0 + i * dx;
    xs.push(x);
    if (day.future) {
      peaks.push(null);
      return;
    }
    if (day.items > 0) {
      const h = 14 + (day.items / max) * 48;
      pts.push([x - 12, base], [x - 6, base + 4], [x - 2, base - h], [x + 3, base + 8], [x + 8, base - 6], [x + 12, base]);
      peaks.push([x - 2, base - h]);
      if (day.today) rest = pts.length - 4; // the peak
    } else {
      pts.push([x - 6, base], [x - 3, base - 1.5], [x, base + 1], [x + 3, base]);
      peaks.push(null);
      if (day.today) rest = pts.length - 2; // the ripple's centre
    }
  });
  const points = pts.map(([x, y]) => [r2(x), r2(y)] as [number, number]);
  const lastPast = points[points.length - 1];
  const hasFuture = days.some((d) => d.future);
  if (!hasFuture) points.push([width - 4, base]);
  if (rest < 0) rest = points.length - 1;
  const total = lengthOf(points);
  const riderPts = points.slice(0, rest + 1);
  return {
    width,
    height,
    baseline: base,
    d: toPath(points),
    future: hasFuture ? `M${lastPast[0]} ${base}L${width - 4} ${base}` : null,
    rider: toPath(riderPts),
    points,
    xs,
    peaks,
    todayAt: total ? lengthOf(riderPts) / total : 0,
  };
}

/** One sentence for assistive tech: what each day held. */
export function describeWeek(days: RhythmDay[]) {
  const parts = days
    .filter((d) => !d.future)
    .map((d) => `${d.long}${d.today ? " (today)" : ""}: ${d.items ? `${d.items} ${d.items === 1 ? "activity" : "activities"}` : "no session"}`);
  return `This week so far. ${parts.join(". ")}.`;
}
