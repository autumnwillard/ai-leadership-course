/**
 * E3.2: decide what to do about five repeated review comments. The checks are real: each one looks
 * at the text of every change, so what it catches, misses and blocks by mistake isn't written down anywhere.
 */

export type TopicId = "log" | "time" | "skip" | "name" | "why";
export type Change = { topic: TopicId; bad: boolean; /** Folder, or the part of the change this is. */ where: string; code: string; about: string };
export type Option = {
  id: string;
  text: string;
  days: number;
  /** What the check looks for. Left out if nothing is checked. */
  stops?: (c: Change) => boolean;
  /** Changes the code so the mistake can't be written. Nobody can switch this off. */
  never?: true;
};
export type Topic = { id: TopicId; name: string; says: string; about: string; harm?: string; options: Option[] };
export type Picks = Record<TopicId, string>;

/** Days of engineering time to spend before next month starts. */
export const DAYS = 3;
/** False alarms in a month that the team will put up with. After the next one, they switch the checks off. */
export const PATIENCE = 3;
/** Repeated comments that Lena has time to write each week. */
export const LENA = 2;

const lena: Option = { id: "lena", text: "Leave it for Lena to spot", days: 0 };

export const TOPICS: Topic[] = [
  {
    id: "log",
    name: "Private details in the log",
    says: "This writes a client's phone number to the log. Please take it out.",
    about: "The log is a record of what the program did. An outside company stores it, so nothing private should be in there.",
    harm: "A client's phone number or email ended up where an outside company can read it, and Larkspur had to tell the clinic.",
    options: [
      lena,
      { id: "wide", text: "Check: stop any log line with the word “phone” or “email” in it", days: 0.5, stops: (c) => /^log\(.*(phone|email)/i.test(c.code) },
      { id: "exact", text: "Check: stop a log line that's given client.phone, client.email or the whole client", days: 0.5, stops: (c) => /^log\(.*\bclient(\.phone|\.email|\))/.test(c.code) },
      { id: "never", text: "Change the log itself, so it hides every phone number and email it's given", days: 2, never: true },
    ],
  },
  {
    id: "time",
    name: "The wrong time zone",
    says: "This uses our computer's clock. The clinic is three hours behind us.",
    about: "In this code, new Date() reads the clock of Larkspur's own computer. That's fine for timing something, but wrong for an appointment.",
    harm: "A clinic in another time zone was given the wrong time, and clients turned up when it was closed.",
    options: [
      lena,
      { id: "wide", text: "Check: stop every new Date()", days: 0.5, stops: (c) => c.code.includes("new Date(") },
      { id: "exact", text: "Check: stop new Date() in the reminders and bookings folders", days: 0.5, stops: (c) => /^(reminders|bookings)$/.test(c.where) && c.code.includes("new Date(") },
      { id: "never", text: "Give every appointment one shared time function that always uses the clinic's zone, and remove the other ways", days: 2, never: true },
    ],
  },
  {
    id: "skip",
    name: "A test switched off",
    says: "This test was failing, so it's been switched off. Please fix it instead.",
    about: "A test runs the code and compares the result with the right answer. Writing test.skip turns it off, and then everything looks fine.",
    harm: "The test that was switched off would have caught a double booking. Two clients got the same appointment.",
    options: [
      lena,
      { id: "wide", text: "Check: stop any change to a test that's already there", days: 0.5, stops: (c) => c.where === "tests, edited" },
      { id: "exact", text: "Check: stop test.skip", days: 0.5, stops: (c) => c.code.startsWith("test.skip(") },
    ],
  },
  {
    id: "name",
    name: "An unclear name",
    says: "I can't tell what this name means.",
    about: "Engineers name each thing in the code. A vague name slows down the next person to read it, but customers never notice.",
    options: [
      lena,
      { id: "wide", text: "Check: stop names shorter than four letters", days: 0.5, stops: (c) => /^(const|let) \w{1,3} /.test(c.code) },
      { id: "exact", text: "Check: stop the names data, temp, info and stuff", days: 0.5, stops: (c) => /^(const|let) (data|temp|info|stuff) /.test(c.code) },
    ],
  },
  {
    id: "why",
    name: "Nobody asked for it",
    says: "This works, but does any clinic need it?",
    about: "Every change comes with a short explanation. Lena sometimes reads it and finds that the work wasn't worth doing.",
    options: [
      lena,
      { id: "wide", text: "Check: stop a change with fewer than eight words of explanation", days: 0.5, stops: (c) => c.where === "explanation" && c.code.split(" ").length < 8 },
      { id: "exact", text: "Check: stop a change that doesn't mention clinics", days: 0.5, stops: (c) => c.where === "explanation" && !/clinic/i.test(c.code) },
    ],
  },
];

const bad = (topic: TopicId, where: string, code: string, about: string): Change => ({ topic, bad: true, where, code, about });
const good = (topic: TopicId, where: string, code: string, about: string): Change => ({ topic, bad: false, where, code, about });

export const LAST_MONTH: Change[] = [
  bad("log", "reminders", 'log("Sent to " + client.phone)', "Writes the client's phone number."),
  bad("log", "reminders", 'log("Bounced", client.email)', "Writes the client's email address."),
  bad("log", "bookings", 'log("Booking failed", client)', "Writes everything about the client, phone number included."),
  good("log", "reminders", 'log("Email reminder sent")', "Says an email went out, but not who to."),
  good("log", "reminders", 'log("Phone line busy")', "Nobody's number is in it."),
  good("log", "bookings", 'log("Booking failed", client.id)', "The client's id means nothing outside Larkspur."),

  bad("time", "reminders", "sendAt = new Date(day)", "Sends the reminder at the wrong hour."),
  bad("time", "bookings", "starts = new Date(slot)", "Books the wrong hour."),
  bad("time", "reports", "today = new Date()", "Monday's report leaves out Monday evening."),
  good("time", "website", "opened = new Date()", "Times how long a page takes to load."),
  good("time", "settings", "changed = new Date()", "Notes when an engineer changed a setting."),
  good("time", "reminders", "began = new Date()", "Times how long it takes to send them all."),

  bad("skip", "tests, edited", 'test.skip("no double booking")', "It was failing, and nobody found out why."),
  bad("skip", "tests, edited", 'test.skip("refund is right")', "It was failing, and nobody found out why."),
  good("skip", "tests, edited", 'test("Team costs $14")', "The price is changing, so the test has to change too."),
  good("skip", "tests, edited", 'test("sends 48 hours ahead")', "Reminders now go out earlier."),
  good("skip", "tests, new", 'test("books on a leap day")', "A new test."),

  bad("name", "bookings", "const d2 = noShows", "It holds missed appointments. Who'd guess?"),
  bad("name", "bookings", "let temp = openSlots", "It holds the free appointments."),
  bad("name", "reports", "const stuff = unpaid", "It holds the unpaid bills."),
  bad("name", "bookings", "const x1 = busyDays", "It holds the busiest days."),
  bad("name", "reports", "const info = visits", "It holds last week's visits."),
  good("name", "bookings", "const day = booking.day", "Short, and clear."),
  good("name", "reports", "const tax = total * rate", "Short, and clear."),
  good("name", "reports", "const data = readFile(name)", "It could be any file, so a general name fits."),
  good("name", "reports", "let temp = tempFolder()", "It really is a temporary folder."),

  bad("why", "explanation", "Lets clinics pick from 40 colors for weekends in the calendar", "No clinic has asked for this."),
  bad("why", "explanation", "Adds a second search box so clinics can search from the footer", "No clinic has asked for this."),
  good("why", "explanation", "Fixes a typo on the sign-in page", "Small, and worth doing."),
  good("why", "explanation", "Stops double bookings", "Support hears about these every week."),
  good("why", "explanation", "Makes the calendar open twice as fast", "Sam in Support asked for it."),
];

/** Next month's changes, in order, for each of its four weeks. */
export const NEXT_MONTH: Change[][] = [
  [
    good("name", "settings", "const data = readFile(prices)", "A general name fits."),
    bad("name", "reminders", "let temp = nextVisit", "It holds the next appointment."),
    bad("name", "reports", "const x1 = lateFees", "It holds late fees."),
    good("log", "reminders", 'log("Phone reminders are on")', "Nobody's number is in it."),
    bad("log", "reminders", 'log("Texted " + client.phone)', "Writes the client's phone number."),
    good("skip", "tests, edited", 'test("reminder has the address")', "The reminder now includes the address."),
    bad("time", "reminders", "sendAt = new Date(visit)", "Sends the reminder at the wrong hour."),
    good("why", "explanation", "Fixes a broken link", "Small, and worth doing."),
    bad("skip", "tests, edited", 'test.skip("one client per slot")', "It was failing, and nobody found out why."),
    good("time", "website", "clicked = new Date()", "Times how long a page takes to answer."),
  ],
  [
    good("name", "website", "const info = page.info", "The tool they use calls it that."),
    bad("name", "reports", "const info = refunds", "It holds refunds."),
    good("time", "reminders", "began = new Date()", "Times how long it takes to send them all."),
    bad("time", "reports", "week = new Date()", "Puts Sunday evening's visits in the wrong week."),
    good("log", "reminders", 'log("Ends in", client.phone.slice(-2))', "Only the last two digits, which the team agreed is fine."),
    bad("why", "explanation", "Lets clinics add a drum roll before the calendar opens", "No clinic has asked for this."),
    good("skip", "tests, edited", 'test("yearly price")', "The price is changing."),
    good("name", "bookings", "const end = start + length", "Short, and clear."),
    good("why", "explanation", "Makes search faster", "Sam in Support asked for it."),
  ],
  [
    good("name", "reports", "let temp = tempFolder()", "It really is a temporary folder."),
    bad("name", "bookings", "const stuff = lateVisits", "It holds late arrivals."),
    good("name", "settings", "const id = office.id", "Every engineer knows what an id is."),
    bad("why", "explanation", "Adds a page where clinics can see their busiest minute", "No clinic has asked for this."),
    good("time", "bookings", "asked = new Date()", "Times how long saving a booking takes."),
    bad("log", "bookings", 'log("Booking moved", client)', "Writes everything about the client."),
    bad("time", "bookings", "ends = new Date(slot)", "Books the wrong hour."),
    good("skip", "tests, edited", 'test("two offices")', "Clinics can now have two offices."),
    bad("skip", "tests, edited", 'test.skip("moves a booking")', "It was failing, and nobody found out why."),
    good("why", "explanation", "Stops reminders going out twice", "Support hears about these every week."),
  ],
  [
    good("name", "bookings", "const data = readFile(holidays)", "A general name fits."),
    bad("name", "bookings", "let data = holidays", "It holds the days a clinic is closed."),
    good("name", "reports", "const sum = add(bills)", "Short, and clear."),
    good("log", "reminders", 'log("Email is turned off")', "Nobody's address is in it."),
    bad("log", "reminders", 'log("Could not reach", client.email)', "Writes the client's email address."),
    bad("time", "bookings", "opens = new Date(hours)", "Shows the wrong opening time."),
    good("time", "settings", "saved = new Date()", "Notes when an engineer changed a setting."),
    good("skip", "tests, edited", 'test("Team costs $12 until renewal")', "Existing customers keep their price for now."),
    good("why", "explanation", "Fixes the Spanish reminder", "It had a wrong word in it."),
    good("name", "website", "const tab = page.tab", "Short, and clear."),
  ],
];

export const START: Picks = { log: "lena", time: "lena", skip: "lena", name: "lena", why: "lena" };
export const topicOf = (id: TopicId) => TOPICS.find((t) => t.id === id)!;
export const pickOf = (picks: Picks, id: TopicId) => topicOf(id).options.find((o) => o.id === picks[id])!;
export const daysFor = (picks: Picks) => TOPICS.reduce((sum, t) => sum + pickOf(picks, t.id).days, 0);

/** What happens to a change before anybody reads it. */
export type Verdict = "never" | "caught" | "missed" | "alarm" | "through";
export function verdict(c: Change, picks: Picks, checksOn = true): Verdict {
  if (c.bad && pickOf(picks, c.topic).never) return "never";
  const stopped = checksOn && TOPICS.some((t) => pickOf(picks, t.id).stops?.(c));
  return c.bad ? (stopped ? "caught" : "missed") : stopped ? "alarm" : "through";
}

export type Fate = Exclude<Verdict, "missed"> | "lena" | "out";
export type Week = { fates: { change: Change; fate: Fate }[]; /** The false alarm that made the team switch the checks off. */ off?: Change };

/** Lets next month happen, one change at a time. */
export function nextMonth(picks: Picks) {
  let on = true;
  let alarms = 0;
  const weeks: Week[] = NEXT_MONTH.map((changes) => {
    let time = LENA;
    const week: Week = { fates: [] };
    for (const change of changes) {
      const v = verdict(change, picks, on);
      if (v === "alarm" && ++alarms > PATIENCE) {
        on = false;
        week.off = change;
      }
      week.fates.push({ change, fate: v !== "missed" ? v : time-- > 0 ? "lena" : "out" });
    }
    return week;
  });
  const all = weeks.flatMap((w) => w.fates);
  const count = (fate: Fate) => all.filter((f) => f.fate === fate).length;
  const harms = TOPICS.filter((t) => t.harm && all.some((f) => f.fate === "out" && f.change.topic === t.id));
  return {
    weeks,
    on,
    alarms,
    harms,
    stopped: count("caught") + count("never"),
    lena: count("lena"),
    /** Features nobody needed that went out anyway. */
    unneeded: all.filter((f) => f.fate === "out" && f.change.topic === "why").length,
    win: on && harms.length === 0 && daysFor(picks) <= DAYS,
  };
}
