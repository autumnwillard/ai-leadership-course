/** "Give one sentence to six agents" (E2.3). Ask the cities two questions, and see if six agents would still build six different things. */
export type AskId = "urgent" | "last" | "button" | "wish" | "watch" | "where";
export const MOST = 2;

export const ASKS: { id: AskId; ask: string; answer: string }[] = [
  { id: "urgent", ask: "How urgent is this for you?", answer: "“Very. We'd like it before the summer.”" },
  { id: "last", ask: "What happened to the last person who complained?", answer: "“They locked the bike and walked off. The next morning, they'd paid for a twelve-hour ride.”" },
  { id: "button", ask: "Would a bigger Return button help?", answer: "“Oh, yes, I'm sure that would be nice.”" },
  { id: "wish", ask: "What would you like the app to do?", answer: "“Just make it simple. It shouldn't be so much work.”" },
  { id: "watch", ask: "Can I watch three people bring a bike back?", answer: "Under the train station, all three lock their bike. Then they hold up their phone, because it has no signal down there." },
  { id: "where", ask: "Which stations do the complaints come from?", answer: "“Nearly all from the four that are under a train station.”" },
];

const BUTTON = "A bigger Return button";
const TEXT = "A text that says your ride is still running";
const REFUND = "Money back after a very long ride";
const LATER = "The phone sends the return later, once it has a signal";
const UPSTAIRS = "A note that says to go upstairs first";
/** What the cities needed. */
export const RIGHT = "The lock ends the ride, with or without the phone";

/** What the six agents build, for what you know. Only useful answers change it. */
const BUILDS: Record<string, string[]> = {
  "": [BUTTON, "A list of stations with free space", "A photo of the parked bike", "Directions to the nearest station", "No questions at the end of a ride", "A reminder to lock the bike"],
  last: [TEXT, REFUND, "Every ride ends after two hours", "A reminder to lock the bike", TEXT, BUTTON],
  watch: [LATER, UPSTAIRS, LATER, "A list of stations with a signal", LATER, UPSTAIRS],
  where: ["Directions to the stations under trains", "A list of stations with free space", "The four stations are off the map", BUTTON, "Directions to the stations under trains", "A photo of the parked bike"],
  button: Array(6).fill(BUTTON),
  "last,button": [BUTTON, TEXT, BUTTON, REFUND, BUTTON, BUTTON],
  "button,watch": [LATER, BUTTON, UPSTAIRS, BUTTON, LATER, BUTTON],
  "button,where": Array(6).fill(BUTTON),
  "last,where": [TEXT, REFUND, TEXT, RIGHT, "Every ride ends after two hours", TEXT],
  "watch,where": [LATER, UPSTAIRS, LATER, LATER, LATER, UPSTAIRS],
  "last,watch": Array(6).fill(RIGHT),
};
const USEFUL: AskId[] = ["last", "button", "watch", "where"];

export function builds(asked: AskId[]) {
  return BUILDS[USEFUL.filter((id) => asked.includes(id)).join()];
}
export type Result = "six" | "some" | "polite" | "ready";
export function result(asked: AskId[]): { kind: Result; different: number } {
  const all = builds(asked);
  const different = new Set(all).size;
  const kind = different > 1 ? (different === 6 ? "six" : "some") : all[0] === RIGHT ? "ready" : "polite";
  return { kind, different };
}
