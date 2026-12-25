/** "Where does the work pile up?" (L1.2). One reviewer, N agents, one 8-hour day. */
export const DAY = 480;
export const EVERY = 30; // each agent finishes a draft this often, in minutes

export type Draft = { doneAt: number; shippedAt: number; skipped: boolean; missed: boolean };

export function simulateQueue(agents: number, minutesEach: number, lightLane: boolean): Draft[] {
  const done: number[] = [];
  for (let k = 1; k <= DAY / EVERY; k++) for (let a = 0; a < agents; a++) done.push(k * EVERY - Math.round((a * EVERY) / agents));
  done.sort((a, b) => a - b);
  let free = 0;
  let slips = 0;
  return done.map((doneAt, i) => {
    if (lightLane && i % 2 === 1) return { doneAt, shippedAt: doneAt, skipped: true, missed: false };
    const shippedAt = (free = Math.max(free, doneAt) + minutesEach);
    // One draft in four has a mistake. Under 20 minutes, you start to miss some.
    slips += 0.25 * Math.max(0, 1 - minutesEach / 20);
    const missed = slips >= 1;
    if (missed) slips -= 1;
    return { doneAt, shippedAt, skipped: false, missed };
  });
}

export function queueAt(drafts: Draft[], t: number) {
  const shipped = drafts.filter((d) => d.shippedAt <= t);
  const waiting = drafts.filter((d) => d.doneAt <= t && d.shippedAt > t).length;
  return { shipped, waiting, missed: shipped.filter((d) => d.missed).length };
}

export const GOAL = { ship: 30, waiting: 2 };
export const queueSolved = (s: ReturnType<typeof queueAt>) =>
  s.shipped.length >= GOAL.ship && s.waiting <= GOAL.waiting && s.missed === 0;
