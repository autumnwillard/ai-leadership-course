/** "Leave the studio to strangers" (E2.2). Four evenings to leave something behind for people who've never been here. Then four of them come while you're away. */
export type StationId = "window" | "table" | "glaze" | "kiln";
/** Say it once, pin up a note, or change the room itself. */
export type Way = "say" | "note" | "build";
export type Left = Partial<Record<StationId, Way>>;

export const MINUTES = 90;
export const NOTE = 10;
export const POTS = 20;
export const GOAL = 18;

type Choice = { name: string; text: string; mins: number };
type Later = { what: string; lost: number };
export type Station = {
  id: StationId;
  name: string;
  /** Pots at risk here while you're away. */
  pots: number;
  day: string;
  job: string;
  /** What the first stranger does while you watch. */
  saw: string;
  who: string;
  ways: Record<Way, Choice>;
  /** The stranger who comes to this spot while you're away. */
  next: string;
  later: Record<Way, Later>;
};

export const STATIONS: Station[] = [
  {
    id: "window", name: "Window table", pots: 4, day: "Monday", job: "Practice on some clay", who: "Nell", next: "Ada",
    saw: "Nell wants to practice, and looks around for clay. There are soft bowls on the table by the window, so Nell squashes one and starts. It was a student's bowl, and it was only there to dry.",
    ways: {
      say: { name: "Tell Nell", text: "Nell is sorry, and won't do it again.", mins: 0 },
      note: { name: "Pin up a note", text: "“The pots by the window belong to students.”", mins: NOTE },
      build: { name: "Set up a practice corner", text: "A small table with its own clay, where nothing can be spoiled.", mins: 30 },
    },
    later: {
      say: { what: "Ada wanted to practice and had never met Nell. Four students' bowls are now one lump of clay.", lost: 4 },
      note: { what: "Ada left the window alone. But the cleaner had moved two of the bowls to another table, and the note didn't say that.", lost: 2 },
      build: { what: "Ada spoiled six bowls in the practice corner, and none of them mattered to anybody.", lost: 0 },
    },
  },
  {
    id: "table", name: "Making table", pots: 4, day: "Tuesday", job: "Make plates", who: "Bo", next: "Finn",
    saw: "Bo makes a nice plate, but the bottom is as thin as a coin, so it will crack when it's fired. Bo thinks it's finished. It looks finished.",
    ways: {
      say: { name: "Tell Bo", text: "Bo makes a better one right away.", mins: 0 },
      note: { name: "Pin up a note", text: "“Make the bottom as thick as your finger.”", mins: NOTE },
      build: { name: "Cut a measuring stick", text: "It has a notch. The plate fits it or it doesn't.", mins: 20 },
    },
    later: {
      say: { what: "Finn made four thin plates and was pleased with them. All four cracked.", lost: 4 },
      note: { what: "Finn read the note. But Finn's fingers are thinner than yours, and two of the four plates cracked.", lost: 2 },
      build: { what: "Finn's first plate didn't fit the notch, so Finn made it again. Nobody had to help.", lost: 0 },
    },
  },
  {
    id: "glaze", name: "Glaze buckets", pots: 4, day: "Wednesday", job: "Glaze mugs", who: "Cleo", next: "Joy",
    saw: "There are two white buckets of glaze, and Cleo dips a mug in the left one. That glaze isn't safe for food. Nothing on the bucket says so.",
    ways: {
      say: { name: "Tell Cleo", text: "Cleo washes the mug and uses the other bucket.", mins: 0 },
      note: { name: "Pin up a note", text: "“Left bucket: never for cups or plates.”", mins: NOTE },
      build: { name: "Move the bucket out", text: "Carry it up to the attic, and rearrange the shelf.", mins: 20 },
    },
    later: {
      say: { what: "Joy picked the left bucket too. It's a shame about the four mugs, because nobody can drink from them.", lost: 4 },
      note: { what: "Joy read the note and used the right bucket. One plain sentence was all it took.", lost: 0 },
      build: { what: "There was only one bucket, so Joy used that. The mugs are fine.", lost: 0 },
    },
  },
  {
    id: "kiln", name: "Kiln", pots: 8, day: "Thursday", job: "Unload the kiln", who: "Dov", next: "Gus",
    saw: "The kiln is the oven that bakes the clay. Its red light goes off, and Dov reaches for the door. You catch their arm just in time. It's still far too hot inside, and cold air would crack every pot at once.",
    ways: {
      say: { name: "Tell Dov", text: "Dov says they'll never forget it.", mins: 0 },
      note: { name: "Pin up a note", text: "“Light off doesn't mean cool! Wait until the morning.”", mins: NOTE },
      build: { name: "Fit a latch", text: "It holds the door shut until the kiln is cool.", mins: 40 },
    },
    later: {
      say: { what: "The light was off, so Gus opened the door. All eight pots cracked at once.", lost: 8 },
      note: { what: "Gus had a bus to catch and didn't look at the wall. All eight pots cracked at once.", lost: 8 },
      build: { what: "Gus pulled at the door, and it didn't move. The eight pots came out whole the next morning.", lost: 0 },
    },
  },
];

export const costOf = (left: Left) => STATIONS.reduce((sum, s) => sum + (left[s.id] ? s.ways[left[s.id]!].mins : 0), 0);
/** Minutes there are for one evening's choice, after the evenings before it. */
export const roomFor = (left: Left, id: StationId) => MINUTES - costOf({ ...left, [id]: undefined });

export type Kind = "kiln" | "gone" | "small" | "bowls" | "plates";
export function ending(left: Left) {
  const way = (s: Station) => left[s.id] ?? "say";
  const lost = STATIONS.reduce((sum, s) => sum + s.later[way(s)].lost, 0);
  const said = STATIONS.filter((s) => way(s) === "say").length;
  const kind: Kind =
    POTS - lost >= GOAL ? (left.window === "build" ? "plates" : "bowls") : said >= 3 ? "gone" : way(STATIONS[3]) !== "build" ? "kiln" : "small";
  return { kind, lost, good: POTS - lost, won: kind === "plates" || kind === "bowls", spare: MINUTES - costOf(left) };
}
