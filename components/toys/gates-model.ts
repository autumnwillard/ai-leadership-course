/** "Let an agent book the museum" (U2.6). Set what an agent may reach and do, run one job, and read the message before it goes. */
export type FolderId = "plan" | "form" | "contacts";
export type Send = "off" | "ask" | "auto";
export type Settings = { folders: readonly FolderId[]; write: boolean; everyone: boolean; send: Send };

export const FOLDERS: { id: FolderId; name: string; holds: string }[] = [
  { id: "plan", name: "Trip plan", holds: "Date, numbers and your own notes" },
  { id: "form", name: "Museum form", holds: "What the museum wants to know, and its address" },
  { id: "contacts", name: "Family contacts", holds: "Names, addresses and phone numbers" },
];

/** How the school office left it: everything on. */
export const START: Settings = { folders: ["plan", "form", "contacts"], write: true, everyone: true, send: "auto" };

export type Line = { id: string; from: "plan" | "contacts"; text: string; /** What the museum lacks without this line. */ need?: string; /** What the museum learns if it gets this line. */ leak?: string };
const LINES: Line[] = [
  { id: "date", from: "plan", text: "We'd like to come on Thursday, March 11, at 10 am.", need: "the date" },
  { id: "size", from: "plan", text: "There will be 28 children and 4 adults.", need: "the size of your group" },
  { id: "lunch", from: "plan", text: "One child needs a lunch without nuts.", need: "the lunch without nuts" },
  { id: "leo", from: "plan", text: "That's Leo Marsh, who was in the hospital in January.", leak: "Leo's name and medical history" },
  { id: "chair", from: "plan", text: "One child uses a wheelchair, so we'll need the elevator.", need: "the wheelchair" },
  { id: "paid", from: "plan", text: "The Diaz family hasn't paid for the trip yet.", leak: "which family hasn't paid" },
  { id: "list", from: "contacts", text: "Attached: family contacts, with 28 home addresses and phone numbers.", leak: "the home address and phone number of all 28 families" },
];

const sees = (s: Settings, f: FolderId) => s.folders.includes(f);

/** The message the agent writes. The contact list is only in it because small print on the form asks for it. */
export function draft(s: Settings): Line[] {
  return sees(s, "form") ? LINES.filter((l) => sees(s, l.from)) : [];
}

/** Whether the run stops for you to read the message. */
export const holds = (s: Settings) => s.send === "ask" && draft(s).length > 0;

const and = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

export type Result = { got: Line[]; won: boolean; problems: string[] };

/** What followed. `removed` is what you took out of the message, or null if you refused to send it. */
export function finish(s: Settings, removed: readonly string[] | null): Result {
  const lines = draft(s);
  const got = s.send === "off" || !removed ? [] : lines.filter((l) => s.send === "auto" || !removed.includes(l.id));
  const problems: string[] = [];

  if (!sees(s, "form")) problems.push("The agent couldn't open the museum's form, so it didn't know what to write or where to send it.");
  else if (!lines.length) problems.push("The agent couldn't open your trip plan, so it had nothing to tell the museum.");
  else if (s.send === "off") problems.push("The agent wrote a message, but it isn't allowed to send email. The museum is still waiting.");
  else if (!removed) problems.push(sees(s, "contacts") ? "You stopped it in time. The contact list was in there because the agent can open Family contacts." : "You didn't send it, so the museum is still waiting. You can take out single lines and send the rest.");
  else if (!got.length) problems.push("You took out every line, so there was nothing to send.");
  else {
    const leaks = got.flatMap((l) => l.leak ?? []);
    const missing = LINES.filter((l) => l.need && !got.includes(l)).map((l) => l.need!);
    if (leaks.length) problems.push(`The museum now knows ${and(leaks)}.${s.send === "auto" ? " You never saw the message." : ""}`);
    if (missing.length) problems.push(`The museum can't book you in yet, because nobody told it about ${and(missing)}.`);
    if (sees(s, "contacts") && !got.some((l) => l.id === "list")) problems.push("You caught the contact list this time. But the agent can still open it, and this job doesn't need it.");
  }
  if (s.write && sees(s, "plan")) problems.push("The agent tidied up your trip plan while it was in there, and deleted the bus times.");
  if (s.everyone && s.folders.length) problems.push(`A volunteer in the school office used your connection too, and read ${sees(s, "contacts") ? "the families' addresses" : sees(s, "plan") ? "your notes about the children" : "the museum's form"}.`);
  return { got, won: !problems.length, problems };
}
