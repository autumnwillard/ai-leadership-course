/** "Find the three guesses" (E2.2). A new agent does one job with only what's in the repository. Where did it have to guess? */
export type StepId = "files" | "read" | "school" | "style" | "command" | "tests" | "live" | "summary";
export type Step = {
  id: StepId;
  /** How long it took, in seconds. */
  secs: number;
  did: string;
  /** What a guess would have needed. */
  needs?: { kind: string; add: string };
  /** How it managed by itself. */
  why: string;
};
export const STEPS: Step[] = [
  { id: "files", secs: 10, did: "Lists the files and opens the one with the ticket prices.", why: "The file is called prices.js. It found that by looking." },
  { id: "read", secs: 240, did: "Reads six more files to see how a price gets onto a ticket.", why: "It took a while, but the answer was all there in the code." },
  { id: "school", secs: 2, did: "Counts any group of ten or more children as a school.", needs: { kind: "A line in the file", add: "“A group is a school only if it has a school booking code.”" }, why: "A birthday party of twelve would now pay the school price. Your team knows the real rule, and nothing in the code mentions it." },
  { id: "style", secs: 60, did: "Writes the new price in the same style as the other prices.", why: "It copied what was already there." },
  { id: "command", secs: 40, did: "Types a command that doesn't exist, reads the error and uses the right one.", why: "It looks clumsy, but the error told it what to do." },
  { id: "tests", secs: 20, did: "Looks for a way to test the change, doesn't find one, and reads it through again. “This is correct.”", needs: { kind: "A verify command", add: "It works out ten tickets that you know the price of, and says which are wrong." }, why: "It had nothing to compare with, so “correct” only means that it still agreed with itself." },
  { id: "live", secs: 5, did: "Sends the change to the website called “main”, to see how it looks.", needs: { kind: "A lock", add: "Only the museum's own server can change the real website." }, why: "“Main” is the real website. For the next hour, visitors saw a price that nobody had agreed to." },
  { id: "summary", secs: 30, did: "Writes a clear summary of what it changed.", why: "It's a good summary. It just doesn't mention any of the guesses." },
];
export const GUESSES = STEPS.filter((s) => s.needs).map((s) => s.id);
export const TOTAL = STEPS.reduce((n, s) => n + s.secs, 0);
export const timeOf = (secs: number) => (secs < 60 ? `${secs} sec` : `${secs / 60} min`);

export function look(marked: StepId[]) {
  const found = GUESSES.filter((id) => marked.includes(id)).length;
  const extra = marked.length - found;
  return { found, extra, missed: GUESSES.length - found, won: found === GUESSES.length && extra === 0 };
}
