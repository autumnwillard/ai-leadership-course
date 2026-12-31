/**
 * An evidence desk, for a case the reader has to work out. Opening something costs hours, each document holds
 * findings to pin to a board with limited room, and some documents only turn up once another has been read.
 * The case supplies the documents and decides what the pinned findings prove. Pure: the picture is in desk.tsx.
 */
export type Finding = { id: string; text: string };
export type Doc = {
  id: string;
  name: string;
  hours: number;
  /** A lead: it's on the desk once any of these has been read. Leave it out to have it there from the start. */
  after?: string[];
  findings: Finding[];
};
export type DeskState = { read: string[]; pins: string[] };
export const EMPTY_DESK: DeskState = { read: [], pins: [] };

export const hoursLeft = (docs: Doc[], hours: number, read: string[]) => docs.reduce((h, d) => (read.includes(d.id) ? h - d.hours : h), hours);
export const onDesk = <D extends Doc>(docs: D[], read: string[]) => docs.filter((d) => !d.after || d.after.some((id) => read.includes(id)));
export const canRead = (docs: Doc[], hours: number, read: string[], id: string) =>
  read.includes(id) || onDesk(docs, read).some((d) => d.id === id && d.hours <= hoursLeft(docs, hours, read));
/** Reads a document. Going back to one costs nothing. */
export const readDoc = (docs: Doc[], hours: number, s: DeskState, id: string): DeskState =>
  s.read.includes(id) || !canRead(docs, hours, s.read, id) ? s : { ...s, read: [...s.read, id] };

export const docOf = (docs: Doc[], finding: string) => docs.find((d) => d.findings.some((f) => f.id === finding))!;
export const textOf = (docs: Doc[], finding: string) => docOf(docs, finding).findings.find((f) => f.id === finding)!.text;

/** Pins a finding or takes it off. Only what you've read can go up, and nothing goes on a full board. */
export function togglePin(docs: Doc[], room: number, s: DeskState, finding: string): DeskState {
  if (s.pins.includes(finding)) return { ...s, pins: s.pins.filter((p) => p !== finding) };
  return s.pins.length < room && s.read.includes(docOf(docs, finding).id) ? { ...s, pins: [...s.pins, finding] } : s;
}
