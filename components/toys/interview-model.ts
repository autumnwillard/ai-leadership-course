/** "Find out why clients phone" (P2.2). Six turns with Nell, who runs a front desk. What they say, and what you can ask next, depends on the talk so far. */
export const TURNS = 6;

/** What a line of Nell's is worth afterwards. */
export type Kind = "knows" | "agreed" | "guess" | "nothing";
export type Mood = "polite" | "thinking" | "telling";
export type Fact = "call" | "told" | "closes" | "evening" | "twice";
type Line = { says: string; does: string; mood: Mood; kind: Kind; gives?: Fact[] };
type AskId = "why" | "easier" | "last" | "confusing" | "monday" | "reminder" | "sure" | "often" | "said" | "before" | "change" | "stops" | "sent" | "misread" | "previous" | "others";
export type MoveId = AskId | "wait";
export type Turn = Line & { move: MoveId; you: string };

const ASK: Record<AskId, Line & { ask: string; /** What Nell adds if you keep quiet. */ more?: Line }> = {
  why: {
    ask: "Why do your clients phone when they could use the link?",
    says: "Habit, I think. They've always phoned us.", does: "Nell frowns, as if that doesn't quite fit.", mood: "thinking", kind: "guess",
    more: { says: "Although the one yesterday had tried the link. They phoned me straight after.", does: "Nell sits up a little.", mood: "telling", kind: "knows", gives: ["call"] },
  },
  easier: {
    ask: "What would make the link easier for people to use?",
    says: "Ooh. Bigger buttons? My mother always wants bigger buttons.", does: "Nell laughs and shrugs.", mood: "polite", kind: "guess",
    more: { says: "I'm only guessing. I've never used the link myself.", does: "Nell smiles.", mood: "polite", kind: "guess" },
  },
  last: {
    ask: "When did a client last phone you to move a visit?",
    says: "Yesterday, just as I was locking up. They wanted to move their ten o'clock this morning.", does: "Nell nods toward the front door.", mood: "telling", kind: "knows", gives: ["call"],
  },
  confusing: {
    ask: "Do clients find the link confusing?",
    says: "I suppose they might, yes. It could be clearer.", does: "Nell smiles and waits for your next question.", mood: "polite", kind: "agreed",
  },
  monday: {
    ask: "Do phone calls eat up a lot of your Monday mornings?",
    says: "Mondays are busy, yes.", does: "Nell looks at the clock.", mood: "polite", kind: "agreed",
  },
  reminder: {
    ask: "Would it help if clients got a second reminder with the link in it?",
    says: "Oh, sure. That sounds useful.", does: "Nell nods politely.", mood: "polite", kind: "agreed",
  },
  sure: {
    ask: "Do you think they gave up on the link because it was confusing?",
    says: "Probably, yes.", does: "Nell shrugs.", mood: "polite", kind: "agreed",
  },
  often: {
    ask: "How often do you get calls like that?",
    says: "All the time. Well, it feels like all the time.", does: "Nell starts counting on their fingers.", mood: "thinking", kind: "guess",
    more: { says: "There was one on Monday evening, too. That client said the link told them to phone.", does: "Nell holds up two fingers.", mood: "telling", kind: "knows", gives: ["told", "twice"] },
  },
  said: {
    ask: "What did they say when you picked up?",
    says: "They said, ‘Sorry, the link's telling me to phone you.’ So I moved it for them.", does: "Nell looks over at the phone, still thinking about it.", mood: "thinking", kind: "knows", gives: ["told"],
    more: { says: "It does do that. It stops working a day before the visit. We asked for that, so we'd have time to fill the gap.", does: "Nell turns back to you.", mood: "telling", kind: "knows", gives: ["closes"] },
  },
  before: {
    ask: "What had they done before they phoned?",
    says: "They'd opened their reminder and tapped the link. It said they'd have to phone us.", does: "Nell taps on a phone that isn't there.", mood: "telling", kind: "knows", gives: ["told"],
  },
  change: {
    ask: "Should we make that message friendlier?",
    says: "If you like. Friendlier is always good.", does: "Nell smiles.", mood: "polite", kind: "agreed",
  },
  stops: {
    ask: "Why would the link tell them to phone?",
    says: "It stops working a day before the visit. We asked for that, so we'd have time to fill the gap.", does: "Nell points at the calendar.", mood: "telling", kind: "knows", gives: ["closes"],
  },
  sent: {
    ask: "When had they been sent the link?",
    says: "It's in the reminder. That's the only place we put it, and it goes out at six, the evening before.", does: "Nell points at the clock.", mood: "telling", kind: "knows", gives: ["evening"],
  },
  misread: {
    ask: "Could they have misread it?",
    says: "Could be. People don't always read things properly.", does: "Nell shrugs.", mood: "polite", kind: "agreed",
  },
  previous: {
    ask: "And the call before that one?",
    says: "That was Monday evening. The link had told that client to phone, too.", does: "Nell raises an eyebrow.", mood: "telling", kind: "knows", gives: ["twice"],
  },
  others: {
    ask: "Is it the same at other clinics?",
    says: "I couldn't tell you. I only know ours.", does: "Nell shakes their head.", mood: "polite", kind: "nothing",
  },
};

const NOTHING: Line = { says: "Sorry, did you want to ask me something else?", does: "Nell smiles and looks at the clock.", mood: "polite", kind: "nothing" };

export const facts = (log: Turn[]) => new Set(log.flatMap((t) => t.gives ?? []));
export const found = (log: Turn[]) => facts(log).has("closes") && facts(log).has("evening");

/** What you could do next: up to four things, and keeping quiet is one of them once Nell has said something. */
export function choices(log: Turn[]): { id: MoveId; text: string }[] {
  const has = facts(log);
  const asked = new Set(log.map((t) => t.move));
  const pool: AskId[] = !has.has("call")
    ? ["why", "confusing", "easier", "last", "reminder", "monday"]
    : !has.has("told")
      ? ["sure", "said", "often", "before"]
      : found(log)
        ? ["others", "change", "previous", "often", "reminder", "monday"]
        : ["stops", "often", "sent", "change", "misread", "previous", "others", "reminder"];
  const open = pool.filter((id) => !asked.has(id) && !(id === "stops" && has.has("closes")) && !(id === "sent" && has.has("evening")) && !(id === "previous" && has.has("twice")));
  const quiet = log.length > 0 && log.at(-1)!.move !== "wait";
  return [...open.slice(0, quiet ? 3 : 4).map((id) => ({ id, text: ASK[id].ask })), ...(quiet ? [{ id: "wait" as const, text: "Say nothing and wait" }] : [])];
}

export function step(log: Turn[], id: MoveId): Turn[] {
  const last = log.at(-1);
  let line: Line = id === "wait" ? (last && last.move !== "wait" && ASK[last.move].more) || NOTHING : ASK[id];
  if (id === "reminder" && found(log)) line = { says: "Not if the link in it has already stopped working!", does: "Nell laughs.", mood: "telling", kind: "knows" };
  const { says, does, mood, kind, gives } = line;
  const turn: Turn = { move: id, you: id === "wait" ? "" : ASK[id].ask, says, does, mood, kind, gives };
  // The second half of the answer makes Nell see it, too.
  if (!found(log) && found([...log, turn])) {
    turn.says += " Hang on. So by the time they get it, it's already stopped working?";
    turn.does = "Nell stares at you.";
  }
  return [...log, turn];
}

export type Claim = { ok: boolean; text: string; why: string };
export type End = { won: boolean; title: string; text: string; claims: Claim[] };

/** What this conversation lets you tell your team, and what it doesn't. */
export function end(log: Turn[]): End {
  const has = facts(log);
  const did = (...ids: MoveId[]) => log.some((t) => ids.includes(t.move));
  const won = found(log);
  const both = has.has("twice") && did("said", "before");
  const claims: Claim[] = [];

  if (won) claims.push({ ok: true, text: "At Nell's clinic, the link has stopped working by the time clients get it.", why: "Nell told you when it stops and when it's sent." });
  if (has.has("told")) claims.push({ ok: true, text: both ? "The link told two clients to phone." : "The link told one client to phone.", why: both ? "Nell remembers both calls." : "Nell remembers the call." });
  else if (has.has("call")) claims.push({ ok: true, text: "A client phoned yesterday to move a visit.", why: "It happened, but you don't know much about it yet." });

  claims.push({
    ok: false, text: "Clients find the link confusing.",
    why: did("confusing", "sure", "misread") ? "You suggested it and Nell agreed. They never described anybody who was confused." : "Nell never said so. It's still only the AI's guess.",
  });
  if (log.some((t) => t.move === "reminder" && t.kind === "agreed")) claims.push({ ok: false, text: "Clinics want a second reminder.", why: "Nell was being polite about your idea." });
  if (has.has("call"))
    claims.push({ ok: false, text: won ? "This is why clients phone at most clinics." : "Most clinics get calls like this.", why: `You've talked to one clinic${has.has("twice") ? ", about two calls" : ""}. Ask the next one about their last call.` });

  if (won) return { won, title: "You found out why.", text: "Making the link clearer wouldn't have helped the client who phoned. It had already stopped working when they got it, and your team can look into that.", claims };
  if (has.has("closes") || has.has("evening"))
    return { won, title: "You were close.", text: `You know ${has.has("closes") ? "when the link stops working, but not when clients get it" : "when clients get the link, but not why it told one of them to phone"}. You needed both to explain the call.`, claims };
  if (has.has("told")) return { won, title: "You have half a story.", text: "The link told a client to phone, and that's odd. You ran out of time before you found out why it would do that.", claims };
  if (has.has("call")) return { won, title: "You heard about a call, but not what happened.", text: "Nell remembered a client from yesterday. You didn't find out what that client had done or said.", claims };
  return { won, title: "You had a nice chat.", text: "Nell agreed with you and made some guesses, but you didn't hear about a single client. Your team knows as much as it did before.", claims };
}
