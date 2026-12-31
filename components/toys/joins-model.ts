/** "Choose who joins next" (L1.7). Five things people do on a team where agents do the rest, and who can still do each one in two years. */
export type JobId = "choose" | "kitchens" | "judge" | "agents" | "odd";
export type Leaver = "Ruth" | "Kofi";
export type JoinerId = "jo" | "amir" | "vera";

export const JOBS: { id: JobId; name: string; text: string }[] = [
  { id: "choose", name: "Choose the work", text: "Decide what's worth doing at all." },
  { id: "kitchens", name: "Know the customer", text: "Know what a school kitchen is really like." },
  { id: "judge", name: "Judge results", text: "Say what a good menu is, and send back a bad one." },
  { id: "agents", name: "Look after the agents", text: "Set them up, and notice when they get worse." },
  { id: "odd", name: "Handle unusual cases", text: "Know what to do when the oven breaks at ten." },
];
export const TIMES = ["Today", "In one year", "In two years"] as const;

const TEAM: { name: string; does: JobId[] }[] = [
  { name: "You", does: ["choose"] },
  { name: "Ruth", does: ["kitchens", "odd"] },
  { name: "Kofi", does: ["agents"] },
  { name: "Lin", does: ["judge"] },
];

export const JOINERS: { id: JoinerId; name: string; text: string; does: JobId[]; /** Learned in the first year, from the person who does it now. */ learns?: JobId; /** Leaves before two years are over. */ short?: true }[] = [
  { id: "jo", name: "Jo", text: "Has run a dozen agents at once, and set them up from nothing. Has never worked in a kitchen.", does: ["agents"] },
  { id: "amir", name: "Amir", text: "Cooked in a school for three years. Has hardly used agents, and asks why about everything.", does: ["kitchens"], learns: "odd" },
  { id: "vera", name: "Vera", text: "Has planned menus for 25 years and has seen everything. Wants to stop working in 18 months.", does: ["kitchens", "judge", "odd"], short: true },
];

/** Who can do each job at a time (0 is today). Whoever leaves goes just before one year is over, and teaches the newcomer until then. */
export function whoCan(job: JobId, time: number, leaver: Leaver, joiner?: JoinerId): string[] {
  const names = TEAM.filter((p) => p.does.includes(job) && (p.name !== leaver || time === 0)).map((p) => p.name);
  const j = JOINERS.find((x) => x.id === joiner);
  if (j && !(j.short && time === 2) && (j.does.includes(job) || (j.learns === job && time > 0))) names.push(j.name);
  return names;
}
export const darkAt = (time: number, leaver: Leaver, joiner?: JoinerId) => JOBS.filter((j) => !whoCan(j.id, time, leaver, joiner).length);

/** What each choice means, once you've looked at year two. */
export const AFTER: Record<Leaver, Record<JoinerId, string>> = {
  Ruth: {
    jo: "You'd have two people who are very good with agents, and nobody who knows what happens in a kitchen. The menus would come out faster, and nobody could tell which ones a cook can't make.",
    amir: "Amir knew kitchens on the first day, and learned the unusual cases beside Ruth while there was still time. It cost you something this year: Ruth spent a morning a week with Amir, so you had to turn down 20 schools.",
    vera: "The first year was easier than with anybody else. But Vera has stopped working, nobody learned from them, and you're looking for somebody again. It can be the right choice if you spend those 18 months teaching somebody.",
  },
  Kofi: {
    jo: "Jo can take over the agents. What it costs you: Ruth is still the only one who knows kitchens, so that's the next place to fill. This year, you also had two people for a job that needs one.",
    amir: "You'd have two people who know kitchens, which is good to have. But nobody could look after the agents, and they do most of the work here.",
    vera: "Vera could do nearly everything on this team, except the one thing that Kofi takes with them. And in 18 months, Vera leaves too.",
  },
};
