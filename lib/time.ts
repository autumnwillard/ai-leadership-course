/**
 * Lesson time, split into reading and lab. A lesson's `minutes` in module.yaml covers both, and
 * totals are always added up from the lessons that are written. Pure and client-safe.
 */
export type Time = {
  read: number;
  lab: number;
  /** The part of `lab` that has a chat version, so it still counts with "I can't run a terminal" on. */
  chat: number;
};
type Timed = { minutes: number; lab?: { minutes: number; chat?: boolean } };

export const lessonTime = (l: Timed): Time => ({
  read: l.minutes - (l.lab?.minutes ?? 0),
  lab: l.lab?.minutes ?? 0,
  chat: l.lab?.chat ? l.lab.minutes : 0,
});

export const sumTime = (times: Time[]): Time =>
  times.reduce((a, t) => ({ read: a.read + t.read, lab: a.lab + t.lab, chat: a.chat + t.chat }), { read: 0, lab: 0, chat: 0 });

/** "45 min" or "1.9 h", for headers and rows. */
export const shortTotal = (min: number) => (min < 60 ? `${min} min` : `${(min / 60).toFixed(1)} h`);

/** "45 minutes" or "11 hours" (to the nearest half hour), for sentences. */
export function longTotal(min: number) {
  if (min < 60) return `${min} minutes`;
  const h = Math.round(min / 30) / 2;
  return h === 1 ? "1 hour" : `${h} hours`;
}
