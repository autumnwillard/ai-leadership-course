/** The three things that let private data get out (U2.4), on Priya's brief for Brightline. */
export type Switches = { reads: boolean; outsider: boolean; sends: boolean };

export const ALL_ON: Switches = { reads: true, outsider: true, sends: true };

export type Answer = { yes: boolean; text: string };

/** Could the planted instruction get the customer list out? Only with all three. */
export function leak({ reads, outsider, sends }: Switches): Answer {
  if (reads && outsider && sends)
    return { yes: true, text: "It could. An agent may notice the instruction and ignore it, but it may also copy the list into the brief, and Brightline would have it within five minutes." };
  const why = [
    !outsider && "The instruction is in Relay's proposal, so the agent never sees it.",
    !reads && "The agent can't open the list.",
    !sends && "The agent has no way to send anything out.",
  ];
  return { yes: false, text: `No. ${why.filter(Boolean).join(" ")}` };
}

/** Can the agent still do what Priya asked? */
export function brief({ reads, outsider, sends }: Switches): Answer {
  if (outsider && sends) return { yes: true, text: reads ? "Yes. It can read what it needs and save the brief for Brightline." : "Yes. The brief never needed the customer list or the budget." };
  const why = [
    !outsider && "Priya wants a summary of Relay's proposal, and the agent can't read it.",
    !sends && "Whatever it writes, you'd have to send to Brightline yourself.",
  ];
  return { yes: false, text: `Not all of it. ${why.filter(Boolean).join(" ")}` };
}
