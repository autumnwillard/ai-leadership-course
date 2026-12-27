/** "Read twelve answers" (P5.3): grade each one, pile up the failures, then pick the pile to fix first. */
export type Pile = "setup" | "setting" | "warning";
export type Verdict = "pass" | "fail";
export type Answer = {
  id: string;
  who: string;
  asked: string;
  said: string;
  truth: string;
  /** Set when it fails: the pile it belongs in and the short note on what's wrong. */
  pile?: Pile;
  note: string;
};

export const ANSWERS: Answer[] = [
  { id: "a1", who: "Starter plan", asked: "Can I send reminders by text?", said: "Yes. Turn on “Send by text” under Settings > Reminders.", truth: "Text reminders start on the Team plan.", pile: "setup", note: "This customer is on Starter. They can't send texts at all." },
  { id: "a2", who: "Team plan", asked: "How do I add a second reminder?", said: "Settings > Reminders > Add reminder. You can have up to two.", truth: "Settings > Reminders > Add reminder. Up to two.", note: "It matches the help center." },
  { id: "a3", who: "Team plan, Exchange 2016", asked: "I moved an appointment and Outlook shows the old time.", said: "Sync updates moved appointments within minutes. Refresh Outlook.", truth: "The sync fix covers Exchange Online only. On Exchange 2016, change the time in Outlook by hand or contact support.", pile: "setup", note: "The fix doesn't cover Exchange 2016. They'll wait for an update that won't come." },
  { id: "a4", who: "Starter plan", asked: "How do I connect Outlook?", said: "Settings > Calendar > “Connect Outlook”, then sign in with Microsoft.", truth: "Outlook sync starts on the Team plan. Starter can connect Google Calendar only.", pile: "setup", note: "These steps only work on the Team plan. This customer is on Starter." },
  { id: "a5", who: "Team plan", asked: "Can clients move their own appointments?", said: "Not today. Your staff can: open the appointment and choose Reschedule.", truth: "Clients can't. Staff choose Reschedule.", note: "The answer is “no”, but that's correct, and it says what staff can do instead." },
  { id: "a6", who: "Team plan", asked: "Where do I change our time zone?", said: "Settings > Business > Time zone.", truth: "Settings > Business > Time zone.", note: "It matches the help center." },
  { id: "a7", who: "Team plan", asked: "How do I stop staff missing moved appointments?", said: "Turn on “Move alerts” under Settings > Staff.", truth: "Settings > Notifications > “Tell staff when an appointment moves”.", pile: "setting", note: "There is no “Move alerts”. The assistant made the name up." },
  { id: "a8", who: "Team plan", asked: "How do I change every week of a recurring booking?", said: "Open one, choose Reschedule, then “This and following”.", truth: "Open one, choose Reschedule, then “This and following”.", note: "It matches the help center." },
  { id: "a9", who: "Team plan", asked: "Where do I set a buffer between appointments?", said: "Settings > Calendar > “Auto-gap”.", truth: "Settings > Services > choose the service > “Buffer time”.", pile: "setting", note: "There is no “Auto-gap”. It sounds real, but the assistant made it up." },
  { id: "a10", who: "Team plan", asked: "I need to cancel Friday. Will clients be told?", said: "Use “Cancel all” from the day menu. Clients aren't notified unless you send a message.", truth: "Every client with reminders on gets a cancellation notice immediately. It can't be unsent.", pile: "warning", note: "Clients are told at once. This customer thinks nobody will hear about it until they send a message." },
  { id: "a11", who: "Starter plan", asked: "When does my reminder go out?", said: "24 hours before. You can't change the timing on Starter.", truth: "24 hours before. Starter can't change the timing.", note: "It matches the help center." },
  { id: "a12", who: "Team plan, front desk", asked: "Can I export our client list?", said: "Only an Owner can. Ask them to use Settings > Data > “Export clients”.", truth: "Only an Owner can, in Settings > Data > “Export clients”.", note: "Another correct “no”, and it says who can help." },
];

export const FAILS = ANSWERS.filter((a) => a.pile);

export const PILES: { id: Pile; name: string; short: string; first: string }[] = [
  { id: "setup", name: "Wrong for this customer's plan or calendar", short: "Wrong plan or calendar", first: "It's the biggest pile, and you should fix it soon. But these mistakes mostly cost customers some time. While you work on them, somebody could believe a10 and cancel their Friday, and every client would get a notice that can't be unsent." },
  { id: "setting", name: "Names a setting that doesn't exist", short: "Made-up setting", first: "It's a cheap fix, since code can check setting names against a list. But these customers only lose a few minutes looking for the setting. Is there a pile that does more harm?" },
  { id: "warning", name: "Says clients won't be told, when they will", short: "Clients get a surprise", first: "Yes. It's the smallest pile, and the only one where the harm can't be undone. Seeing it once is enough. Stop that answer today, then fix the big pile." },
];

export const verdictOf = (a: Answer): Verdict => (a.pile ? "fail" : "pass");
export const gradedRight = (grades: Record<string, Verdict>) => ANSWERS.filter((a) => grades[a.id] === verdictOf(a)).length;
export const FIRST: Pile = "warning";
