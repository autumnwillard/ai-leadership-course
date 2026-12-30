/** "Three questions before you decide" (J1.3). Eight things said in a meeting, three questions to spend, then a yes or a no. */
export type Who = "Priya" | "Marcus" | "Sam" | "Jordan";
/** What a yes depends on: has anybody tested it, and would anybody notice a mistake? */
export type Need = "tested" | "noticed";
export type Way = {
  ask: string;
  reply: string;
  /** The new fact this question gets. Without one, all you got was reassurance. */
  found?: string;
  /** Why it got you nothing new. */
  why?: string;
};
export type Line = {
  who: Who;
  /** What somebody else said just before. */
  cue?: { who: Who; text: string };
  text: string;
  need?: Need;
  /** Why a good answer here still didn't settle anything, or why there was nothing left to ask. */
  aside?: string;
  ways: [Way, Way, Way];
};

export const QUESTIONS = 3;

export const LINES: Line[] = [
  {
    who: "Priya",
    text: "Our clinics got 4,120 phone messages last week while they were closed. That's from the phone records, Monday to Sunday.",
    aside: "Priya had already said what was counted, when, and where the number came from.",
    ways: [
      { ask: "Where did you get that number?", reply: "From the phone records, Monday to Sunday." },
      { ask: "Is that a lot of messages?", reply: "It feels like a lot if you're the receptionist." },
      { ask: "Are you sure it's that many?", reply: "Yes. I can send you the records if you like." },
    ],
  },
  {
    who: "Jordan",
    text: "Clinics are crying out for this.",
    aside: "Good to know, but you'd already agreed it was worth building. Today's question was whether it's ready.",
    ways: [
      { ask: "Would they mind if we waited?", reply: "Some of them would. They're really keen.", why: "You already knew they were keen." },
      { ask: "How many clinics have asked for it?", reply: "Eleven since June. They'd all like their mornings back.", found: "Eleven clinics have asked for it since June." },
      { ask: "Is that really true?", reply: "Of course it is. Ask anyone on my team!", why: "Jordan heard that you didn't believe them, so they defended themselves." },
    ],
  },
  {
    who: "Marcus",
    text: "It's 95% accurate.",
    need: "tested",
    ways: [
      { ask: "How confident are you in that, out of ten?", reply: "Nine. It's the best result we've had.", why: "You got a number, but it's how Marcus feels about it." },
      { ask: "Can we get it to 98% by Monday?", reply: "Not by Monday. We might reach 96%.", why: "You asked for more of something before you knew what it was." },
      {
        ask: "What does it have to do to count as accurate?",
        reply: "Write a word down correctly. We compared 200 of its written messages with the recordings, and 95% of the words were right. We haven't counted how often it then changes the right appointment.",
        found: "The 95% is about words. Nobody has counted how often it changes the right appointment.",
      },
    ],
  },
  {
    who: "Priya",
    text: "It's worked every time I've tried it.",
    need: "tested",
    ways: [
      {
        ask: "Which messages did you try it with?",
        reply: "About a dozen. I recorded them myself, at my desk, so they were all nice and clear. We haven't let it change appointments from real patients' messages yet.",
        found: "Priya tried a dozen clear messages of their own. It hasn't changed an appointment from a real patient's message yet.",
      },
      { ask: "Has anyone tested this properly?", reply: "Yes! We've all been testing it for weeks.", why: "It sounded like a complaint, so Priya stood up for the team." },
      { ask: "So you'd be happy to use it at your own clinic?", reply: "Definitely. I'm really impressed with it.", why: "You asked for Priya's opinion again, and you'd already heard it." },
    ],
  },
  {
    who: "Marcus",
    cue: { who: "Sam", text: "The old version couldn't follow messages in Spanish." },
    text: "The new model fixes that.",
    aside: "Marcus was right, and now you know it. But writing a message down correctly isn't the same as changing the right appointment.",
    ways: [
      { ask: "So Spanish isn't a problem anymore?", reply: "It shouldn't be, no.", why: "You repeated the claim, so all Marcus had to do was agree with it." },
      { ask: "Did both versions get the same messages?", reply: "Yes, the same 50. The old one wrote down 9 of them properly, and the new one did 48.", found: "With the same 50 Spanish messages, it went from writing down 9 properly to 48." },
      { ask: "Is it the best model we could use?", reply: "It's the newest one, and people say it's very good.", why: "It might be a very good model and still get Spanish messages wrong." },
    ],
  },
  {
    who: "Marcus",
    text: "It's a lot faster now, too.",
    aside: "It's true, but these messages come in while the clinic is closed, so nobody is waiting for those seven seconds.",
    ways: [
      { ask: "Is it fast enough for the clinics?", reply: "Oh, easily.", why: "You got a yes, without anything behind it." },
      { ask: "Could you make it faster still?", reply: "Sure, if you give us a couple of weeks.", why: "You offered the team more work, and learned nothing about Monday." },
      { ask: "How long does one message take?", reply: "Four seconds. It used to be eleven.", found: "It handles a message in 4 seconds. It used to take 11." },
    ],
  },
  {
    who: "Sam",
    text: "On Thursday I watched nine receptionists look for the button that turns it on. All nine found it without any help.",
    aside: "Sam had already said what was counted, with whom, and when.",
    ways: [
      { ask: "How many people was that?", reply: "Nine, and all nine found it." },
      { ask: "Will the other clinics find it too?", reply: "I'd expect so, after watching those nine." },
      { ask: "Was it easy for them?", reply: "Yes. They all found it by themselves." },
    ],
  },
  {
    who: "Priya",
    text: "And if it does get one wrong, the clinic will catch it.",
    need: "noticed",
    ways: [
      { ask: "Do you trust them to do that?", reply: "Completely. Receptionists notice everything.", why: "It's about whether receptionists are careful, and nobody doubted that." },
      {
        ask: "How would the clinic find out?",
        reply: "Hmm. We don't show them what it changed. So they'd probably find out when the patient turns up and isn't in the calendar.",
        found: "Clinics can't see what it changed. They'd find out when the patient turned up.",
      },
      { ask: "Is that a risk we can live with?", reply: "I think so. It really won't happen much.", why: "You asked for a verdict before you knew what the risk was." },
    ],
  },
];

export type Ask = { line: number; way: number };
export const wayOf = (a: Ask) => LINES[a.line].ways[a.way];
export const knows = (asks: Ask[], need: Need) => asks.some((a) => LINES[a.line].need === need && !!wayOf(a).found);

/** What one question got you. */
export function worth(a: Ask): { mark: "key" | "aside" | "nothing"; text: string } {
  const { need, aside } = LINES[a.line];
  const w = wayOf(a);
  if (w.found && need) return { mark: "key", text: w.found };
  return { mark: w.found ? "aside" : "nothing", text: (w.why ?? aside)! };
}

export type End = {
  win: boolean;
  title: string;
  text: string;
  hint?: string;
  /** Out of every 40 messages: how many it got wrong, and whether somebody stopped them. Nothing if it isn't on. */
  wrong?: number;
  caught?: boolean;
};

/** A month later. A no only helps if you can say what you're waiting for, and that comes from what you found out. */
export function outcome(asks: Ask[], yes: boolean): End {
  const tested = knows(asks, "tested");
  const noticed = knows(asks, "noticed");
  if (yes)
    return {
      win: false,
      title: "Patients are turning up for appointments they don't have",
      text: "It writes messages down well, but it changes the wrong appointment for about one message in eight. That's around 500 a week. Clinics can't see the changes, so they find out when a patient is standing at the desk. After ten days, you had to turn it off.",
      hint:
        tested && noticed
          ? "You had found out that nobody had counted the wrong changes, and that nobody would notice them. Either one was a good reason to wait."
          : tested
            ? "You had found out that this hadn't been tested, which was a good reason to wait."
            : noticed
              ? "You had found out that nobody would notice a mistake, which was a good reason to wait."
              : "Your team didn't hide this from you. They didn't know it, and none of your questions brought it up.",
      wrong: 5,
    };
  if (tested && noticed)
    return {
      win: true,
      title: "It's on, and the receptionists have their mornings back",
      text: "You could tell the team what you were waiting for: a count of how often it changes the right appointment, and a way for clinics to see each change. The count showed that one message in eight went wrong, mostly for patients with two appointments. The team fixed most of those. A receptionist now approves each change, which takes a few minutes a day, and they catch the ones that are still wrong.",
      wrong: 2,
      caught: true,
    };
  if (tested)
    return {
      win: false,
      title: "It makes fewer mistakes, but nobody sees them",
      text: "You asked for a count of how often it changes the right appointment. One message in eight went wrong, so the team fixed most of those, and you turned it on. It still gets about 1 in 20 wrong. Clinics only find out when the patient turns up.",
      hint: "You found out that it hadn't been tested. You didn't find out what happens after a mistake.",
      wrong: 2,
    };
  if (noticed)
    return {
      win: false,
      title: "Receptionists are listening to every message again",
      text: "You asked for a way for clinics to see each change, so now a receptionist approves them all. They soon noticed that one in eight was wrong, which nobody had warned them about. They stopped trusting it and went back to playing every message, so it doesn't save them any time.",
      hint: "You found out that nobody would notice a mistake. You didn't find out whether anyone had tested how often it makes one.",
      wrong: 5,
      caught: true,
    };
  return {
    win: false,
    title: "You're back in the same meeting",
    text: "You said “not yet”, but you couldn't tell the team what you were waiting for. Marcus guessed that you wanted it faster, so they spent the month on that. Nobody has looked at whether it changes the right appointment.",
    hint: "Look for the claims that would worry you most if they turned out to be wrong.",
  };
}
