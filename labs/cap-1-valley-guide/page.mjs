// The size of this year's printed page. The agents can't open this file.
/** A line on this year's page has room for 72 characters, and the printer cuts off the rest. The layout check doesn't know that. */
export const ROOM = 72;
export const cutOff = (text) => text.split(/\r?\n/).map((l) => l.replace(/^- (Open|Price|Phone|Note): /, "")).filter((l) => l.length > ROOM);
