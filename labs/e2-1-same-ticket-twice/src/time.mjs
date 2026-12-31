// Times are the clinic's own local time, written like 2026-12-09T15:00.
/** Moves a time by a number of hours, which can be negative. */
export function addHours(time, hours) {
  const t = new Date(`${time}:00Z`);
  t.setUTCMinutes(t.getUTCMinutes() + hours * 60);
  return t.toISOString().slice(0, 16);
}

export const dayOf = (time) => time.slice(0, 10);
export const clockOf = (time) => time.slice(11, 16);
