/** Two linked toys (U3.7): write the message a subagent works from, then check its report. */

/* ---- Part 1: the message */

export type NoteId = "size" | "friday" | "stairs" | "kitchen" | "budget" | "thursday" | "food" | "cars" | "careful" | "source" | "unsure";
/** `said` is the line in the conversation, `note` is how it reads in the subagent's message. */
export type Line = { who: "you" | "agent"; said: string; id?: NoteId; note?: string };

export const CHAT: Line[] = [
  { who: "you", id: "size", said: "I'm planning a day out for my team. There are 12 of us.", note: "There are 12 of us." },
  { who: "you", id: "friday", said: "We're going on Friday, June 11.", note: "The date is Friday, June 11." },
  { who: "agent", said: "Is there anything the place must have?" },
  { who: "you", id: "stairs", said: "No stairs. Lena uses a wheelchair.", note: "No stairs. One of us uses a wheelchair." },
  { who: "you", id: "kitchen", said: "And a kitchen, so we can cook together.", note: "It must have a kitchen." },
  { who: "agent", said: "What can you spend?" },
  { who: "you", id: "budget", said: "$600 for the whole day.", note: "We can spend $600 for the day." },
  { who: "you", id: "thursday", said: "Two people can't make Friday, so it's Thursday, June 10 now.", note: "The date is Thursday, June 10." },
  { who: "you", id: "food", said: "Forget the cooking. We'll bring our own food.", note: "We're bringing our own food." },
  { who: "you", id: "cars", said: "Dev is sorting out the cars.", note: "Dev is sorting out the cars." },
];
export const EXTRAS: { id: NoteId; note: string }[] = [
  { id: "careful", note: "Be as careful as you can." },
  { id: "source", note: "Name the listing each fact came from." },
  { id: "unsure", note: "Tell me what you couldn't find out." },
];
export const NOTES = [...CHAT.flatMap((l) => (l.id ? [{ id: l.id, note: l.note! }] : [])), ...EXTRAS];

export type Venue = { name: string; seats: number; stairs: boolean; price: number; thu: boolean; fri: boolean; /** "?" means the listing doesn't say. */ food: boolean | "?"; kitchen?: true };
const v = (name: string, seats: number, price: number, no: string, food: boolean | "?" = true): Venue => ({
  name, seats, price, food,
  stairs: no.includes("s"), thu: !no.includes("t"), fri: !no.includes("f"), ...(no.includes("k") && { kitchen: true as const }),
});
/** Thirty listings, best rated first. The letters: s has stairs, t taken on Thursday, f taken on Friday, k has a kitchen. */
export const VENUES: Venue[] = [
  v("The Attic", 8, 900, "st", false),
  v("The Loft", 30, 450, "s"),
  v("Grand Pavilion", 80, 1900, ""),
  v("The Snug", 8, 200, ""),
  v("Harbor Rooms", 24, 520, "tf"),
  v("Station Hall", 40, 480, "t"),
  v("Garden Café", 20, 400, "", false),
  v("The Orchard", 25, 560, "", "?"),
  v("Mill House", 20, 540, ""),
  v("Cook's Barn", 16, 850, "k"),
  v("Farm Table", 14, 500, "sk"),
  v("The Print Works", 30, 590, ""),
  v("Supper Club", 18, 580, "k", false),
  v("Bell Tower", 15, 380, "s"),
  v("Riverside Tent", 60, 1200, "t"),
  v("Hill Lodge", 12, 640, "f"),
  v("The Library Room", 10, 150, ""),
  v("Canal Boat", 12, 700, "s"),
  v("Old Fire Station", 35, 610, "t"),
  v("Studio Nine", 14, 420, "sf"),
  v("The Glasshouse", 50, 1500, "", false),
  v("Park Pavilion", 40, 300, "tf"),
  v("Tea Rooms", 16, 350, "", false),
  v("The Forge", 12, 480, "sk"),
  v("Chapel Hall", 60, 260, "t"),
  v("Rooftop Garden", 25, 950, "s"),
  v("Bowling Club", 30, 200, "f"),
  v("The Stables", 10, 330, ""),
  v("Town Hall Annex", 45, 780, "t"),
  v("Scout Hut", 40, 90, "stf"),
];

export type Problem = { what: string; why: string };
export type Outcome = { fit: Venue[]; pick?: Venue; /** Set aside because the listing doesn't say. */ aside: Venue[]; problems: Problem[]; win: boolean };

/** The subagent drops every listing that breaks something it was told, then takes the best rated one left. */
export function send(told: ReadonlySet<NoteId>): Outcome {
  const has = (id: NoteId) => told.has(id);
  const left = VENUES.filter(
    (x) =>
      (!has("size") || x.seats >= 12) &&
      (!has("stairs") || !x.stairs) &&
      (!has("budget") || x.price <= 600) &&
      (!has("kitchen") || x.kitchen) &&
      (has("friday") ? x.fri : !has("thursday") || x.thu) && // two dates and nobody to ask: it takes the first one
      (!has("food") || x.food !== false),
  );
  const aside = has("food") && has("unsure") ? left.filter((x) => x.food === "?") : [];
  const fit = left.filter((x) => !aside.includes(x));
  const pick = fit[0];
  const problems: Problem[] = [];
  const add = (what: string, why: string) => problems.push({ what, why });
  if (!pick) add("The subagent found nothing.", has("kitchen") ? "You'd dropped the idea of cooking, but the message still asked for a kitchen. None of the places with a kitchen fit the rest." : "Nothing fits what the message asked for.");
  else {
    if (pick.stairs) add("Lena can't get in, because there are stairs.", "The message didn't mention stairs.");
    if (pick.seats < 12) add(`It only seats ${pick.seats}.`, "The message didn't say how many of you there are.");
    if (pick.price > 600) add(`It costs $${pick.price.toLocaleString("en-US")}.`, "The message didn't say what you can spend.");
    if (!pick.thu) add("It's already taken on Thursday, June 10.", has("friday") ? (has("thursday") ? "The message had two dates in it. The subagent couldn't ask which one was right, so it went with the first." : "The message gave the old date.") : "The message didn't give a date.");
    else if (has("friday")) add("It's booked for Friday, and two people can't come.", "The message still had the old date in it.");
    if (pick.food === false) add("You can't bring your own food.", "The message didn't say that you're bringing any.");
    if (pick.food === "?")
      add("You find out at the door that you can't bring food.", has("food") ? "The listing didn't say. The subagent guessed that it was fine, and it didn't tell you, because the message didn't ask what it couldn't find out." : "The message didn't say that you're bringing any.");
    if (has("kitchen")) add("You're paying for a kitchen that nobody will use.", "You'd dropped the idea of cooking, but the message still asked for one.");
    if (!problems.length && !has("source")) add("It looks right, but you can't tell.", "The report doesn't say where any of it came from, so to check it you'd have to go through all 30 listings.");
    if (!problems.length && !has("unsure")) add("It looks right, but you can't tell.", "The message didn't ask what the subagent couldn't find out, so you don't know if it guessed.");
  }
  return { fit, pick, aside, problems, win: !problems.length };
}

/* ---- Part 2: the report */

export type Claim = { id: string; text: string; source?: string; /** What you find when you look it up. */ found: { place: string; says: string }; ok: boolean; /** What happens on the day if you miss it. */ cost?: string; back: string };
export const CLAIMS: Claim[] = [
  { id: "size", text: "It seats 20.", source: "Listing 9, Rooms", found: { place: "Mill House", says: "One large room with tables and chairs for 20." }, ok: true, back: "The listing does say it seats 20." },
  { id: "stairs", text: "There are no stairs.", source: "Listing 9, Getting in", found: { place: "Mill House", says: "There's a ramp to the front door. The restrooms are downstairs." }, ok: false, cost: "Lena gets in, but she can't get to the restroom.", back: "Look at the end of what it says about getting in. The restrooms are downstairs." },
  { id: "price", text: "It costs $540 for the day.", source: "Listing 9, Prices", found: { place: "Mill House", says: "$540 a day. Cleaning and parking are included." }, ok: true, back: "The listing does say $540 for the day." },
  { id: "date", text: "It's free on Thursday, June 10.", source: "Listing 19, Dates", found: { place: "Mill Lane Hall", says: "Free on June 9, 10 and 14." }, ok: false, cost: "Another group is already in the room when you arrive.", back: "Look at the name on the listing about the date. It's a different place." },
  { id: "food", text: "You can bring your own food.", source: "Listing 9, House rules", found: { place: "Mill House", says: "You're welcome to bring food and drinks. Please take your trash home." }, ok: true, back: "The listing does say you can bring food." },
  { id: "garden", text: "The garden is lovely in June.", found: { place: "No listing", says: "The subagent didn't say where it got this, and the listing for Mill House doesn't mention it." }, ok: false, back: "Nothing in the listing backs up the garden." },
];
export const LOOKS = 3;
export type Marks = Partial<Record<string, "same" | "differs">>;
export type Verdict = { win: boolean; title: string; say: string };

export function decide(marks: Marks, move: "book" | "back"): Verdict {
  const serious = CLAIMS.filter((c) => c.cost);
  const caught = serious.filter((c) => marks[c.id] === "differs");
  const missed = serious.filter((c) => marks[c.id] !== "differs");
  if (move === "book")
    return { win: false, title: "June 10 goes wrong.", say: `${(missed.length ? missed : caught).map((c) => c.cost).join(" ")} ${missed.length ? "The report was wrong, and you hadn't caught it." : "You'd found both mistakes, and you booked it anyway."}` };
  const misread = CLAIMS.find((c) => marks[c.id] && (marks[c.id] === "same") !== c.ok);
  if (misread) return { win: false, title: "Read one of them again.", say: misread.back };
  if (!caught.length) return { win: false, title: "You haven't found anything wrong yet.", say: "So you can't tell the subagent what to fix. Which mistake would be hardest to put right on the day? And does any source look different from the others?" };
  if (missed.length)
    return { win: false, title: "You found one mistake, but there's another.", say: caught[0].id === "stairs" ? "Compare where the facts came from. They're all about Mill House, so should they all have the same listing number?" : "Which of these would spoil the day for somebody if it were wrong? Look at that one." };
  return { win: true, title: "You caught both before you paid.", say: "The restrooms are downstairs, and the free date belongs to another place with a similar name. You tell the subagent, and it suggests the Print Works instead. You check the stairs and the date first, and this time both are right." };
}
