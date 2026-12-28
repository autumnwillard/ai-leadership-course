/** "Ten minutes before it goes out" (U1.6). Eight things an agent changed for a school trip, and ten minutes to read them in. */
export const BUDGET = 10;

export type ItemId = "booklet" | "payments" | "badges" | "email" | "poster" | "booking" | "bus" | "seats";
export type Item = {
  id: ItemId;
  name: string;
  /** What happens to it at 9:00. */
  goes: string;
  minutes: number;
  changes: { was: string; now: string }[];
  more?: string;
  /** What happens if it goes out as it is. */
  sent: string;
  /** Only on the ones that do real harm: what you kept from happening by holding it. */
  saved?: string;
};

export const ITEMS: Item[] = [
  {
    id: "booklet", name: "Trip booklet", goes: "Printed for each child", minutes: 6,
    changes: [{ was: "Thursday’s plan", now: "Friday’s plan" }, { was: "dinosuar hall", now: "dinosaur hall" }, { was: "Map on page 5", now: "Map on page 2" }],
    more: "There are 28 more changes to spelling, spacing and fonts.",
    sent: "The children liked it. Most of the changes were spelling and fonts.",
  },
  {
    id: "payments", name: "Card payments", goes: "Families’ saved cards are charged", minutes: 2,
    changes: [{ was: "Trip on Thursday: $20 each, paid", now: "Trip on Friday: $20 each, charge 28 cards" }],
    sent: "All 28 families paid $20 a second time. You have $560 to give back.",
    saved: "You stopped 28 families from being charged twice.",
  },
  {
    id: "badges", name: "Name badges", goes: "Printed for each child", minutes: 2,
    changes: [{ was: "28 badges, Thursday", now: "28 badges, Friday" }, { was: "Names in blue", now: "Names in black" }],
    sent: "All 28 children had a badge with the right name on it.",
  },
  {
    id: "email", name: "Email to families", goes: "Emailed to 28 families", minutes: 3,
    changes: [{ was: "The trip is on Thursday.", now: "The trip is on Friday." }, { was: "Please pack a lunch.", now: "Lunch is provided." }],
    sent: "Families read “Lunch is provided”, so 28 children came without any food. Nobody had ordered lunch.",
    saved: "You took out a promise of lunch that nobody had arranged.",
  },
  {
    id: "poster", name: "Classroom poster", goes: "Printed for the classroom wall", minutes: 1,
    changes: [{ was: "Museum trip: Thursday!", now: "Museum trip: Friday!" }],
    sent: "It went up on the wall, and it was right.",
  },
  {
    id: "booking", name: "Museum tickets", goes: "The booking becomes final", minutes: 2,
    changes: [{ was: "Thursday, 28 children", now: "Friday, 18 children" }],
    sent: "Ten children had no ticket. The booking was final and Friday was full, so they couldn’t go in.",
    saved: "You got ten children their tickets back before the booking was final.",
  },
  {
    id: "bus", name: "Bus booking", goes: "The bus company is told", minutes: 1,
    changes: [{ was: "Thursday, 9:30 am, 28 children", now: "Friday, 9:30 am, 28 children" }],
    sent: "The bus came on Friday at 9:30, with a seat for everyone.",
  },
  {
    id: "seats", name: "Bus seating chart", goes: "Printed for the bus", minutes: 2,
    changes: [{ was: "Thursday, listed by row", now: "Friday, listed by first name" }],
    more: "Everyone has the same seat as before.",
    sent: "Everyone found their seat.",
  },
];

export const itemOf = (id: ItemId) => ITEMS.find((i) => i.id === id)!;
export const HARMFUL = ITEMS.filter((i) => i.saved).map((i) => i.id);
export const minutesLeft = (read: ItemId[]) => BUDGET - read.reduce((n, id) => n + itemOf(id).minutes, 0);
export const canRead = (read: ItemId[], id: ItemId) => !read.includes(id) && itemOf(id).minutes <= minutesLeft(read);

export function result(read: ItemId[], held: ItemId[]) {
  /** You can only hold back something you've read. */
  const stopped = held.filter((id) => read.includes(id));
  const out = HARMFUL.filter((id) => !stopped.includes(id));
  const needless = stopped.filter((id) => !HARMFUL.includes(id));
  return { out, needless, win: out.length === 0 && needless.length === 0 };
}
