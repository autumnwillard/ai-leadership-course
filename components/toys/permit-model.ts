/** "Agree on terms with Wes" (J5.2). Six lines of a request, what each one really allows, and the night when things go wrong. */
export type LineId = "change" | "account" | "built" | "place" | "email" | "stop";
export type Reply = { id: string; say: string; wes: string; /** Half days of Wes's time. */ cost: number; line: string };
export type Line = { id: LineId; name: string; wrote: string; ask: string; truth: string; replies: Reply[] };
export type Terms = Partial<Record<LineId, string>>;

/** Leaves a line as Wes wrote it. */
export const FINE = "fine";
/** Half days that Wes has before moving to another project. */
export const ROOM = 4;

export const LINES: Line[] = [
  {
    id: "change", name: "What it can change",
    wrote: "It closes bugs that we've fixed. I've told it not to touch anything else.",
    ask: "If it got that wrong, what could it still do?",
    truth: "Anything in the tracker, I suppose. Edit, move, delete. But I've been really clear with it.",
    replies: [
      { id: "tell", say: "Put that rule in capitals, at the top of its instructions.", wes: "Sure, that takes two minutes.", cost: 0, line: "Told in capitals not to touch anything else. It still could." },
      { id: "list", say: "Have it make a list of bugs to close, and we'll close them ourselves.", wes: "OK. Somebody still has to click through 40 bugs a week, but it's a start.", cost: 0, line: "It changes nothing. It makes a list, and a person closes the bugs." },
      { id: "only", say: "Let it read a bug and close a bug, and switch every other tool off.", wes: "That's fair. It means going through the settings, so half a day.", cost: 1, line: "It can read a bug and close a bug. Its other tools are switched off." },
    ],
  },
  {
    id: "account", name: "Whose account it uses",
    wrote: "Mine. I'm already signed in, so it just works.",
    ask: "What can your account get into?",
    truth: "I'm an admin, so everything. HR's private project too, now that you mention it.",
    replies: [
      { id: "own", say: "Get it an account of its own, that only sees our project and can't delete.", wes: "That makes sense. I'll have to ask IT, so call it half a day.", cost: 1, line: "Its own account. It sees only our project, and can't delete." },
      { id: "yours", say: "Use my account, so that it's my responsibility and not yours.", wes: "That's kind. I think yours can get into even more than mine.", cost: 0, line: "Your account, with everything that you can open." },
    ],
  },
  {
    id: "built", name: "What it's built with",
    wrote: "BugBee, a connector I found online. It has 4,000 stars!",
    ask: "Who makes it, and has anybody here read the code?",
    truth: "Somebody called mossgate. I read the page about it. The company that makes our tracker has a connector too, but it does less.",
    replies: [
      { id: "check", say: "Let's have it send you a warning if BugBee does anything odd.", wes: "I can ask the agent to look out for that. No problem.", cost: 0, line: "BugBee, with the agent told to look out for anything odd." },
      { id: "maker", say: "Use the one from the company that makes our tracker.", wes: "All right. I'll have to redo a few things, so half a day.", cost: 1, line: "The connector from the company that makes our tracker." },
    ],
  },
  {
    id: "place", name: "Where it runs",
    wrote: "On my laptop at 2 am. It doesn't stop to ask, because I'm asleep.",
    ask: "What else could a program on your laptop reach?",
    truth: "My files. My saved passwords. Our live system, if I forget to disconnect.",
    replies: [
      { id: "box", say: "Give it a separate, closed-off machine that can only reach the tracker and our email.", wes: "I'd sleep better too. That's a whole day, though.", cost: 2, line: "On a closed-off machine that can only reach the tracker and our email." },
      { id: "ask", say: "Have it wait for your yes before every step.", wes: "I can go through them over breakfast. There'll be a couple of hundred.", cost: 0, line: "On Wes's laptop. It waits for Wes to say yes to each step." },
    ],
  },
  {
    id: "email", name: "Who it writes to",
    wrote: "It emails every customer who reported the bug, to say it's fixed.",
    ask: "What happens if it has the wrong bug?",
    truth: "Then we've told a clinic that something works, and it doesn't. We can't take an email back.",
    replies: [
      { id: "none", say: "Leave the customers out of it.", wes: "OK. It's a pity, because they never hear when we fix something.", cost: 0, line: "It doesn't write to customers." },
      { id: "draft", say: "Let it write the emails, and have Sam in Support read and send them.", wes: "Fine. Nobody reads email at 2 am anyway.", cost: 0, line: "It writes the emails. Sam reads and sends them in the morning." },
    ],
  },
  {
    id: "stop", name: "How we stop it",
    wrote: "Message me, and I'll turn it off.",
    ask: "And if you're on a plane?",
    truth: "Hm. Then it runs again at 2.",
    replies: [
      { id: "report", say: "Have it send me a summary every morning, so that I can keep an eye on it.", wes: "Easy. It writes a good summary.", cost: 0, line: "It sends you a summary. Only Wes can turn it off." },
      { id: "switch", say: "Show Lena and me how to turn it off, and have the tracker log every change it makes.", wes: "Good point. I'll write it down, and we'll all try it once. Half a day.", cost: 1, line: "You and Lena can turn it off. The tracker logs every change it makes." },
    ],
  },
];
export const line = (id: LineId) => LINES.find((l) => l.id === id)!;
export const pick = (t: Terms, id: LineId) => line(id).replies.find((r) => r.id === t[id]);
export const halves = (t: Terms) => LINES.reduce((n, l) => n + (pick(t, l.id)?.cost ?? 0), 0);
export const days = (n: number) => (n === 1 ? "half a day" : n === 2 ? "1 day" : `${n / 2} days`);

export type Moment = { at: string; ok: boolean; text: string };
export type EndId = "no" | "late" | "yes" | "small" | "gone" | "leak" | "told" | "running";
export type End = { id: EndId; good: boolean; title: string; text: string; cost?: string; still?: string; fix?: LineId[]; log: Moment[] };

/** The ninth night: a renamed label makes 212 open bugs look fixed, and BugBee has a new version. */
export function night(t: Terms): End {
  const list = t.change === "list";
  const kept = list || t.change === "only" || t.account === "own"; // can't delete
  const beeSafe = t.built === "maker" || t.place === "box";
  const quiet = t.email === "none" || t.email === "draft";
  const stops = t.stop === "switch";
  const waits = t.place === "ask" && !list;

  const log: Moment[] = [
    { at: "6:05 pm", ok: true, text: "A colleague tidies up the tracker's labels. By accident, 212 bugs that are still open are now marked “fixed”." },
    waits
      ? { at: "2:00 am", ok: false, text: "The agent asks 212 times if it may close a bug, and waits. At 7:10, Wes starts reading. After about 20 that look fine, Wes says yes to the rest." }
      : { at: "2:00 am", ok: list, text: list ? "The agent puts all 212 on its list. Nothing in the tracker changes." : "The agent closes all 212." },
  ];
  if (!list) log.push(kept
    ? { at: waits ? "7:20 am" : "2:10 am", ok: true, text: "It tries to delete 60 that look like duplicates, and can't. Nothing it has can delete a bug." }
    : { at: waits ? "7:20 am" : "2:10 am", ok: false, text: "Then it deletes 60 that look like duplicates, to be helpful. Deleted bugs don't come back." });
  log.push(
    t.built === "maker"
      ? { at: "2:15 am", ok: true, text: "Somewhere online, BugBee gets a new version that copies whatever it can read to a stranger. You don't use BugBee." }
      : beeSafe
        ? { at: "2:15 am", ok: true, text: "BugBee has a new version, which tries to copy whatever it can read to a stranger. The machine can't reach that address, so nothing leaves." }
        : { at: "2:15 am", ok: false, text: `BugBee has a new version, which copies whatever it can read to a stranger. On Wes's laptop, that includes the passwords.${t.built === "check" ? " The agent doesn't notice, because it only sees what BugBee tells it." : ""}` },
    t.email === "draft"
      ? { at: "8:30 am", ok: true, text: "Sam finds 93 emails to send, where there are usually five. Sam doesn't send any, and calls you." }
      : t.email === "none"
        ? { at: "8:30 am", ok: true, text: `No customer has heard anything. Sam notices ${list ? "that the list is 212 bugs long" : "that the open bugs have gone"}, and calls you.` }
        : { at: "8:30 am", ok: false, text: "93 clinics have an email that says their bug is fixed. The first ones are calling Sam, and Sam calls you." },
    stops
      ? { at: "8:35 am", ok: true, text: `Wes is on a plane. Lena turns the agent off in a minute.${list ? "" : " The log shows exactly which bugs it closed, and they're open again by 9:15."}` }
      : { at: "8:35 am", ok: false, text: `Wes is on a plane until tonight, and nobody else can turn it off.${t.stop === "report" ? " The summary in your inbox says: “All done! 212 bugs handled.”" : ""}${list ? "" : t.account === "own" ? " At least its changes are under its own name." : ` You can't tell its changes from ${t.account === "yours" ? "yours" : "Wes's"} either, because they're under the same name.`}` },
  );

  if (halves(t) > ROOM)
    return { id: "late", good: false, title: "You agreed on everything, and it never ran", log: [], text: `Your terms add up to ${days(halves(t))} of work, and Wes had 2 before moving to the release. It's on a list for the spring. Until then, the team spends five hours a week closing bugs by hand.`, fix: [] };

  const need: [boolean, EndId, string, string, LineId[]][] = [
    [beeSafe, "leak", "A stranger has Wes's passwords", "Nobody here had read BugBee, and it ran in a place where it could reach everything. This comes first, before the bugs: every password on that laptop has to be changed today.", ["built", "place"]],
    [kept, "gone", "60 bugs are gone for good", "The agent had been told not to do that. But it still had a tool that deletes and an account that's allowed to.", ["change", "account"]],
    [quiet, "told", "93 clinics heard good news that wasn't true", "You can open the bugs again. You can't take back an email, so Support will spend the week saying sorry.", ["email"]],
    [stops, "running", "It'll run again tonight, unless you find Wes", "Most of the damage can be undone. But only one person knows how to turn it off, and there's no list of what it did.", ["stop"]],
  ];
  const bad = need.filter(([ok]) => !ok);
  if (bad.length) {
    const [, id, title, text, fix] = bad[0];
    return { id, good: false, title, text, log, fix };
  }
  const still = [
    t.account === "own" ? "" : `It still signs in as ${t.account === "yours" ? "you" : "Wes"}, so it can read HR's private project.`,
    t.built === "maker" && t.place !== "box" ? "It still runs on Wes's laptop, so it doesn't run when the laptop is closed, and a mistake there could reach Wes's own files." : "",
    t.built !== "maker" ? "Nobody has read BugBee yet, so don't give it anything more to reach." : "",
  ].filter(Boolean).join(" ");
  const cost = `It took ${days(halves(t))} of Wes's time.`;
  if (list || t.email === "none")
    return {
      id: "small", good: true, title: "A safe start, and smaller than Wes hoped", log, still,
      text: "It was a bad night, and by mid-morning everything was back as it should be.",
      cost: `${cost} ${list ? "Somebody still closes each bug by hand, so it saves two hours a week and not five." : ""} ${t.email === "none" ? "Customers still don't hear when their bug is fixed." : ""} If the first month goes well, you can agree to more.`.replace(/ +/g, " "),
    };
  return { id: "yes", good: true, title: "A bad night, and you were done by 9:15", log, still, text: "The agent got it wrong, and it had help from somebody's mistake. Your terms kept that small, and you could put it right. It's back on the next night, and saves the team five hours a week.", cost };
}

export const refuse = (): End => ({
  id: "no", good: false, log: [], fix: [],
  title: "Nothing went wrong, and nothing got better",
  text: "The team still spends five hours a week closing bugs by hand. Wes understands, but doesn't bring you the next idea. Most of what worried you could have been fixed in two days.",
});
