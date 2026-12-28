/** "Send it back to what it missed" (U1.1). An agent answered from a folder it only partly read. */
export type FileId = "hall-contract.txt" | "bus-booking.txt" | "lunch-order.txt" | "our-schedule.txt" | "guest-forms.txt" | "hall-flyer.txt" | "last-year.txt" | "budget.txt";
export type ClaimId = "bus" | "allergy" | "lunch" | "hall";
export type TraceFile = {
  id: FileId;
  /** What the agent had read before its first answer. */
  saw: "all" | "part" | "none";
  read: string[];
  /** What it reads if you send it back. */
  rest?: string[];
  /** Why this file doesn't settle a question it isn't the source for. */
  about: string;
};
export const FILES: TraceFile[] = [
  { id: "hall-contract.txt", saw: "part", read: ["Riverside Hall rental contract", "Friday, main room, up to 40 people", "You can come in from 8:00 a.m.", "Leaving and cleaning: see line 71"], rest: ["Line 71: Everybody has to be out by 4:00 p.m."], about: "It only covers the rental." },
  { id: "bus-booking.txt", saw: "all", read: ["Friday, 26 seats", "Pickup at 7:10 a.m. outside the office"], about: "It only covers the bus." },
  { id: "lunch-order.txt", saw: "all", read: ["26 lunches: 24 guests and 2 spare", "Peanut noodles, salad, fruit", "Delivered to the hall at 12:15"], about: "It says what you ordered, but not what people can eat." },
  { id: "our-schedule.txt", saw: "all", read: ["The plan you wrote for the day", "9:00 Welcome", "12:15 Lunch", "5:30 Last talk ends", "6:00 Packed up and gone"], about: "It's the plan you wrote, so it can't tell you what the hall or your guests have said." },
  { id: "guest-forms.txt", saw: "none", read: [], rest: ["24 guests replied", "Two of them wrote: nut allergy"], about: "It only covers the guests." },
  { id: "hall-flyer.txt", saw: "none", read: [], rest: ["Riverside Hall: open 8 a.m. to 10 p.m.", "Your own hours are in your contract"], about: "It's an ad for the hall, and it says your own hours are in your contract." },
  { id: "last-year.txt", saw: "none", read: [], rest: ["Last year's meetup, 18 guests", "No allergies. We left the hall at 6:00."], about: "It's about last year's meetup, with different guests and a different booking." },
  { id: "budget.txt", saw: "none", read: [], rest: ["Hall $600, bus $480, lunch $390"], about: "It only lists what things cost." },
];
export const file = (id: FileId) => FILES.find((f) => f.id === id)!;

export type Claim = {
  id: ClaimId;
  text: string;
  /** Finishes "Check ...". */
  ask: string;
  /** The file that settles it. */
  source: FileId;
  /** What it says once it has read the source. Only the guesses have one. */
  fixed?: string;
};
export const CLAIMS: Claim[] = [
  { id: "bus", text: "The bus picks everybody up at 7:10 a.m.", ask: "when the bus comes", source: "bus-booking.txt" },
  { id: "allergy", text: "Nobody who's coming has a food allergy.", ask: "whether anybody has a food allergy", source: "guest-forms.txt", fixed: "Two people have a nut allergy, and you ordered peanut noodles." },
  { id: "lunch", text: "You ordered 26 lunches.", ask: "how many lunches we ordered", source: "lunch-order.txt" },
  { id: "hall", text: "You have the hall until 6:00 p.m.", ask: "when we have to leave the hall", source: "hall-contract.txt", fixed: "You have to be out of the hall by 4:00 p.m., and your last talk ends at 5:30." },
];

export const STEPS: { file?: FileId; text: string }[] = [
  { text: "Listed the names of the 8 files" },
  { file: "bus-booking.txt", text: "Read bus-booking.txt, all of it" },
  { file: "our-schedule.txt", text: "Read our-schedule.txt, all of it" },
  { file: "hall-contract.txt", text: "Read hall-contract.txt, lines 1 to 40 of 96" },
  { file: "lunch-order.txt", text: "Read lunch-order.txt, all of it" },
  { text: "Wrote its answer" },
];

/** The statements you've called guesses, each with the file you're sending the agent to ("" if you didn't name one). */
export type Marks = Partial<Record<ClaimId, FileId | "">>;

const marked = (m: Marks) => CLAIMS.filter((c) => m[c.id] !== undefined);

export function message(m: Marks): string[] {
  const lines = marked(m).map((c) => `Check ${c.ask}.${m[c.id] ? ` Read all of ${m[c.id]}.` : ""}`);
  return lines.length ? lines : ["Are you sure about all of that?"];
}

export type Outcome = { reads: FileId[]; fixed: ClaimId[]; win: boolean; reply: string; say: string };

export function send(m: Marks): Outcome {
  const asked = marked(m);
  const reads = [...new Set(asked.flatMap((c) => m[c.id] || []))];
  const fixed = asked.filter((c) => c.fixed && m[c.id] === c.source).map((c) => c.id);
  const allFixed = CLAIMS.every((c) => !c.fixed || fixed.includes(c.id));
  const known = asked.find((c) => !c.fixed);
  const win = allFixed && !known;
  return { reads, fixed, win, reply: !reads.length ? "Yes, I've checked, and it's all correct." : fixed.length ? "I read that, and I've corrected my answer." : "I read that. My answer is the same.", say: say() };

  function say() {
    if (win) return "It read the two files it had missed, and both guesses were wrong. Now you can change the lunch order and end the day earlier, before you send the plan to 24 people.";
    if (!reads.length) return "It says it checked, but there's no new step in its list. It didn't open anything, so you know no more than you did before.";
    if (known) {
      const seen = `It had already read all of ${known.source}, and the answer about ${known.id === "bus" ? "the bus" : "the lunches"} is in there, so that wasn't a guess.`;
      return allFixed ? `Both guesses are fixed. But you also sent it back over something it knew. ${seen} Can you send it back to only what it missed?` : `${seen} Look for a statement that nothing it read backs up.`;
    }
    const lost = asked.find((c) => !fixed.includes(c.id));
    if (lost) {
      const to = m[lost.id];
      return to ? `It read ${to}, but that doesn't tell it ${lost.ask}. ${file(to).about}` : `You didn't say where to look to find out ${lost.ask}, so it repeated its guess.`;
    }
    return "That guess is fixed. But there's another statement here that nothing it read backs up.";
  }
}
