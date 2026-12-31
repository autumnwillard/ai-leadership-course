/** "Take the result apart" (E1.1). Two agents, 20 jobs each. One enthusiast and a pile of tiny jobs made the winner. */
export type Job = { tiny: boolean; held: boolean };
export type Person = { name: string; agent: "Kite" | "Wren"; jobs: Job[] };
export type Leave = { joss: boolean; tiny: boolean };
export type Answer = "kite" | "wren" | "even";

const jobs = (tiny: number, held: number, back: number): Job[] => [
  ...Array.from({ length: tiny }, () => ({ tiny: true, held: true })),
  ...Array.from({ length: held }, () => ({ tiny: false, held: true })),
  ...Array.from({ length: back }, () => ({ tiny: false, held: false })),
];
export const PEOPLE: Person[] = [
  { name: "Joss", agent: "Kite", jobs: jobs(7, 1, 0) },
  { name: "Ana", agent: "Kite", jobs: jobs(2, 2, 2) },
  { name: "Bo", agent: "Kite", jobs: jobs(2, 2, 2) },
  { name: "Dee", agent: "Wren", jobs: jobs(1, 3, 3) },
  { name: "Eli", agent: "Wren", jobs: jobs(1, 4, 2) },
  { name: "Fay", agent: "Wren", jobs: jobs(0, 3, 3) },
];
export const stays = (p: Person, j: Job, leave: Leave) => !(leave.joss && p.name === "Joss") && !(leave.tiny && j.tiny);

export function score(agent: Person["agent"], leave: Leave) {
  const left = PEOPLE.filter((p) => p.agent === agent).flatMap((p) => p.jobs.filter((j) => stays(p, j, leave)));
  const held = left.filter((j) => j.held).length;
  return { held, of: left.length, percent: Math.round((held / left.length) * 100) };
}
