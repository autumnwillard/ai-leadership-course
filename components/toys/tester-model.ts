/** "Try an order page on your neighbor" (P3.2). What Nadia does is worked out from what's on the page and what you tell her. */
export type PartId = "discount" | "cake" | "icing" | "day" | "pickup" | "shops" | "order";
export type SayId = "task" | "hint" | "look";
export const PARTS: { id: PartId; name: string; /** You never asked for it. */ extra?: true }[] = [
  { id: "discount", name: "10% offer", extra: true },
  { id: "cake", name: "lemon cake" },
  { id: "icing", name: "icing colors", extra: true },
  { id: "day", name: "day" },
  { id: "pickup", name: "pickup line" },
  { id: "shops", name: "list of shops", extra: true },
  { id: "order", name: "order button" },
];
export const SAYS: { id: SayId; text: string }[] = [
  { id: "look", text: "Have a look at this page and tell me what you think of it." },
  { id: "task", text: "Order a lemon cake for Saturday, and think out loud." },
  { id: "hint", text: "Order a lemon cake for Saturday, and check which shop it's picked up from." },
];

export type Verdict = "useful" | "stuck" | "silent" | "opinions" | "hinted" | "distracted";
export type Watch = { steps: { part: PartId; text: string }[]; answer: string; verdict: Verdict; why: string };

const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", the ")} and the ${xs.at(-1)}`);

const OPINION: Partial<Record<PartId, string>> = {
  discount: "“10% off is nice.”",
  cake: "“That cake looks good.”",
  icing: "“Pretty colors.”",
  shops: "“I like the Main Street shop.”",
  order: "“It all looks very clear to me.”",
};
const STUCK: Partial<Record<PartId, string>> = {
  cake: "“I can't see a lemon cake to order.”",
  day: "“Where do I say it's for Saturday?”",
  order: "“How do I order it? There's no button.”",
};

export function watch(cut: PartId[], say: SayId): Watch {
  const has = (p: PartId) => !cut.includes(p);
  const steps: Watch["steps"] = [];
  const see = (part: PartId, text: string) => steps.push({ part, text });

  if (say === "look") {
    for (const { id } of PARTS) if (has(id) && OPINION[id]) see(id, OPINION[id]);
    return { steps, answer: "Pick what up? I was only looking.", verdict: "opinions", why: "Nadia told you what she thinks of the page, but she never tried to order. She had no reason to care which shop it was." };
  }

  const extras = say === "task" ? PARTS.filter((p) => p.extra && has(p.id)) : [];
  const busy = extras.filter((p) => p.id !== "shops");
  for (const { id } of PARTS) {
    if (!has(id)) {
      if (!STUCK[id]) continue;
      see(id, STUCK[id]);
      return { steps, answer: "I don't know. I couldn't finish.", verdict: "stuck", why: "You took out something Nadia needs to place an order, so she never got as far as the question you're testing. Put it back." };
    }
    if (id === "cake") see(id, "“Lemon cake. That's the one.”");
    if (id === "day") see(id, "“Saturday, yes.”");
    if (id === "order") see(id, "“And order. Done.”");
    if (id === "pickup") see(id, say === "hint" ? "“You said to check the shop. Here it is, Dock Street.”" : busy.length ? "Nadia scrolls past this without a word." : "“Pick up at Dock Street. Oh, not the Main Street one.”");
    if (say === "hint") continue;
    if (id === "discount") see(id, "“10% off! Do I have to give them my email for that?”");
    if (id === "icing") see(id, "“Ooh, colors. Pink? No, yellow. Does pink cost more?”");
    if (id === "shops") see(id, "“Main Street's open until 6. I could go after work.”");
  }

  if (!has("pickup"))
    return { steps, answer: "Main Street, I suppose. It didn't say.", verdict: "silent", why: "The page no longer says which shop to go to, and that's the line you're testing. Nadia could only guess." };
  if (say === "hint")
    return { steps, answer: "Dock Street.", verdict: "hinted", why: "That's the right shop, but you told Nadia to look for it. Nobody will tell your customers to, so you still don't know if they'd notice." };
  if (extras.length)
    return {
      steps,
      answer: has("shops") ? "Main Street, after work." : "Pick it up? Sorry, I was busy with the rest of it. Main Street?",
      verdict: "distracted",
      why: `That's the wrong shop, but you can't tell why. The pickup line might be easy to miss, or Nadia might have been thinking about the ${list(extras.map((p) => p.name))}. You didn't ask the agent for ${extras.length > 1 ? "those" : "that"}.`,
    };
  return { steps, answer: "Dock Street, on Saturday.", verdict: "useful", why: "Nadia noticed the right shop on her own, and nothing else on the page got in the way. That's a result you can write down." };
}

/** The note to Omar, in three pieces. */
export const NOTE = {
  who: { label: "Who", options: [{ id: "customers", text: "Bakery customers" }, { id: "one", text: "One neighbor" }] },
  did: {
    label: "What happened",
    options: [
      { id: "will", text: "will go to the right shop to pick up a cake" },
      { id: "said", text: "named the right shop without a hint" },
      { id: "liked", text: "liked the new order page" },
    ],
  },
  open: {
    label: "What you still don't know",
    options: [
      { id: "line", text: "if the page makes it clear which shop to go to" },
      { id: "icing", text: "which icing colors people want" },
      { id: "hurry", text: "if a customer in a hurry would notice" },
    ],
  },
} as const;
export type Slot = keyof typeof NOTE;
export type Note = Partial<Record<Slot, string>>;
export const pieceOf = (slot: Slot, note: Note) => NOTE[slot].options.find((o) => o.id === note[slot])?.text;

/** What Omar does after reading the note, and what comes of it. */
export function omar(n: Note): { ok: boolean; says: string; then: string } {
  if (n.did === "liked") return { ok: false, says: "Glad to hear it. So do people know which shop to go to?", then: "Your note doesn't answer the question you were testing. Nadia didn't say she liked the page, either." };
  if (n.who === "customers") return { ok: false, says: "Great, customers get it. I'll put the page online tonight.", then: "Omar thinks you tested it on customers. You tried it on one person, who lives next door to you." };
  if (n.did === "will") return { ok: false, says: "Good. Then I'll stop phoning people to remind them which shop it is.", then: "Your note makes a promise about Saturday. All you know is what Nadia said right after using the page." };
  if (n.open === "line") return { ok: false, says: "So it didn't work? I'll have the pickup line rewritten.", then: "The test did show something small. The line was clear enough for one person who was paying attention, so there's no reason to rewrite it yet." };
  if (n.open === "icing") return { ok: false, says: "I'll ask people about icing, then.", then: "You do have more to find out about the pickup line, but your note sent Omar off to look into something else." };
  return { ok: true, says: "Good start. I'll ask five customers at the counter to try it on their phones before we put it online.", then: "Omar can see what you tested, who tried it and what's still open, so he knows what to do next." };
}
