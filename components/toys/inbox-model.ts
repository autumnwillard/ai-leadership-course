/** "Write to Ingrid" (U2.3). An email that fills in from what you tell the AI, and a reader who thinks out loud as she reads it. */
export type LineId = "thanks" | "date" | "reason" | "omar" | "tech" | "history" | "money" | "board";
/** Ingrid reads this many lines before her next meeting starts. */
export const READS = 5;

type Said = { text: string; thinks: string };
type Line = {
  id: LineId;
  /** What you know, as you'd say it to the AI. Lines without it are only ever the AI's own. */
  fact?: string;
  /** What the email says once you've told it. */
  told?: Said;
  /** What the AI writes until then. Extras stay out of the email until you mention them. */
  gap?: Said;
  /** Ingrid needs this one. The value is what she asks when it's missing. */
  need?: string;
};

/** In the order the AI puts them. */
export const MAIL: Line[] = [
  { id: "thanks", gap: { text: "Thank you for your patience.", thinks: "I haven't been patient. I've been waiting." } },
  {
    id: "date", need: "When will I get it?",
    fact: "It was due January 29. It will now be March 12.",
    told: { text: "The loans export won't be ready on January 29. It will now be March 12.", thinks: "That's late, but now I know." },
    gap: { text: "The loans export will be late. We now expect it by [new date].", thinks: "So when do I get it?" },
  },
  {
    id: "reason", need: "Why is it late again?",
    fact: "A login failure locked 60 libraries out, and fixing it took three weeks.",
    told: { text: "We spent three weeks fixing a login failure that locked 60 libraries out.", thinks: "Fair enough. That had to come first." },
    gap: { text: "The delay is due to [brief reason].", thinks: "Due to what?" },
  },
  { id: "omar", fact: "Omar was the one building it.", told: { text: "Omar, who was building your export, had to stop.", thinks: "Who's Omar? Is this his fault?" } },
  { id: "tech", fact: "The export runs on our new reporting service.", told: { text: "The export runs on our new reporting service.", thinks: "I don't know what that is." } },
  {
    id: "history", need: "Last time you told me a week late. Why should I believe this date?",
    fact: "An earlier date slipped too. We told her a week late, and her board was annoyed with her.",
    told: { text: "Last time, we told you a week after the date had passed, and left you to explain it to your board. I'm sorry.", thinks: "They remember. That helps." },
    gap: { text: "I wanted to tell you as soon as possible.", thinks: "Like last time, when I heard a week late?" },
  },
  { id: "money", fact: "I can't offer her any money off.", told: { text: "I'm not able to offer you any money off.", thinks: "I hadn't asked. Should I have?" } },
  {
    id: "board", need: "My board meets on February 10. What do I tell them?",
    fact: "Her board meets February 10. I can work the numbers out by hand and send them by February 5.",
    told: { text: "For your board on February 10, I'll work the numbers out by hand and send you a spreadsheet by February 5.", thinks: "Good. I can show them that." },
    gap: { text: "Tell me what you need, and I'll see how we can help.", thinks: "My board meets on February 10. What do I tell them?" },
  },
];

/** The order you see them in, so the useful ones don't come first. */
export const FACTS: LineId[] = ["tech", "date", "money", "history", "omar", "board", "reason"];
export const NEEDS = MAIL.filter((l) => l.need).map((l) => l.id);
export const line = (id: LineId) => MAIL.find((l) => l.id === id)!;

export type Draft = { told: LineId[]; cut: LineId[] };
export const START: Draft = { told: [], cut: [] };
export const tell = (d: Draft, id: LineId): Draft => ({ told: [...d.told, id], cut: d.cut.filter((c) => c !== id) });
/** Cutting something you told it also hands the fact back to you. */
export const cut = (d: Draft, id: LineId): Draft => ({ told: d.told.filter((t) => t !== id), cut: [...d.cut, id] });

export type Row = Said & { id: LineId; good: boolean; read: boolean };
export function email({ told, cut }: Draft): Row[] {
  return MAIL.flatMap((l) => {
    const said = told.includes(l.id) ? l.told : cut.includes(l.id) ? undefined : l.gap;
    return said ? [{ id: l.id, ...said, good: told.includes(l.id) && !!l.need }] : [];
  }).map((r, i) => ({ ...r, read: i < READS }));
}

export type Verdict = { kind: "won" } | { kind: "unread" } | { kind: "asks"; asks: string } | { kind: "noise"; thinks: string };
export function verdict(d: Draft): Verdict {
  const rows = email(d);
  if (rows.some((r) => r.good && !r.read)) return { kind: "unread" };
  const missing = NEEDS.find((id) => !rows.some((r) => r.id === id && r.good));
  if (missing) return { kind: "asks", asks: line(missing).need! };
  const noise = rows.find((r) => !r.good);
  return noise ? { kind: "noise", thinks: noise.thinks } : { kind: "won" };
}
