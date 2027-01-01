/** "Run the bad night again" (J5.2). Six parts of an agent's setup, and the night when things go wrong. */
export type PartId = "change" | "account" | "built" | "place" | "email" | "stop";
export type Option = { id: string; text: string; /** Half days of work. */ cost: number };
export type Part = { id: PartId; name: string; now: string; options: Option[] };
export type Setup = Partial<Record<PartId, string>>;

/** Leaves a part as it was on the first night. */
export const SAME = "same";
/** Half days before Wes moves to another project. */
export const ROOM = 4;

export const PARTS: Part[] = [
  {
    id: "change", name: "What it can do to a bug",
    now: "Anything: edit, close or delete. You've told it to close the fixed ones and touch nothing else.",
    options: [
      { id: "tell", text: "Put that instruction in capitals, at the top.", cost: 0 },
      { id: "list", text: "Switch off every tool that changes a bug. It makes a list, and you two close them.", cost: 0 },
      { id: "only", text: "Let it read a bug and close a bug, and switch its other tools off.", cost: 1 },
    ],
  },
  {
    id: "account", name: "Whose account it uses",
    now: "Wes's. Wes is an admin, so it can open and delete everything.",
    options: [
      { id: "own", text: "Its own account, which only sees your project and isn't allowed to delete.", cost: 1 },
      { id: "yours", text: "Yours, so that you'd notice if it did something odd.", cost: 0 },
    ],
  },
  {
    id: "built", name: "How it connects to the tracker",
    now: "Through BugBee, a free connector from the internet. It has 4,000 stars, and neither of you has read its code.",
    options: [
      { id: "check", text: "Keep BugBee, and tell the agent to warn you if it does anything odd.", cost: 0 },
      { id: "maker", text: "Use the connector from the company that makes the tracker.", cost: 1 },
      { id: "read", text: "Read all of BugBee's code together, and stay on the version that you've read.", cost: 2 },
    ],
  },
  {
    id: "place", name: "Where it runs",
    now: "On Wes's laptop, at 2 am. The laptop has Wes's files and saved passwords on it.",
    options: [
      { id: "box", text: "On a separate machine that can only reach the tracker and your email.", cost: 2 },
      { id: "ask", text: "On the laptop, but it waits for Wes to say yes to each step.", cost: 0 },
      { id: "auto", text: "On the laptop, in auto mode. A second AI model checks what the agent is about to do, and blocks what looks risky.", cost: 0 },
    ],
  },
  {
    id: "email", name: "What it tells customers",
    now: "It emails everybody who reported the bug, to say it's fixed.",
    options: [
      { id: "none", text: "Nothing. Leave the customers out of it.", cost: 0 },
      { id: "draft", text: "It writes the emails, and Sam in Support reads and sends them.", cost: 0 },
    ],
  },
  {
    id: "stop", name: "How you stop it",
    now: "Wes can turn it off. Nobody else knows how.",
    options: [
      { id: "report", text: "Have it send you a summary each morning of what it did.", cost: 0 },
      { id: "switch", text: "You and Lena, another engineer, learn to turn it off. The tracker logs each change it makes.", cost: 1 },
    ],
  },
];
export const part = (id: PartId) => PARTS.find((p) => p.id === id)!;
export const pick = (s: Setup, id: PartId) => part(id).options.find((o) => o.id === s[id]);
export const halves = (s: Setup) => PARTS.reduce((n, p) => n + (pick(s, p.id)?.cost ?? 0), 0);
export const days = (n: number) => (n === 0 ? "none" : n === 1 ? "half a day" : n === 2 ? "1 day" : `${n / 2} days`);

export type Moment = { at: string; ok: boolean; text: string };
export type Tile = { id: "closed" | "deleted" | "passwords" | "emails" | "stop"; ok: boolean; big: string; small: string };
export type EndId = "off" | "late" | "good" | "judged" | "small" | "gone" | "leak" | "told" | "running";
export type End = { id: EndId; good: boolean; title: string; text: string; cost?: string; still?: string; fix?: PartId[]; log: Moment[]; tiles: Tile[] };

/** The ninth night: a slip with the labels makes 212 open bugs look fixed, and BugBee has a new version. */
export function night(s: Setup): End {
  if (halves(s) > ROOM)
    return { id: "late", good: false, title: "It was never ready to run", log: [], tiles: [], text: `These changes take ${days(halves(s))}, and Wes had 2 before moving to another project. The agent is half finished, and you still spend five hours a week closing bugs by hand. Choose the changes that matter most.` };

  const list = s.change === "list";
  const cannot = list || s.change === "only" || s.account === "own"; // has no way to delete
  const auto = s.place === "auto";
  const kept = cannot || auto;
  const beeSafe = s.built === "maker" || s.built === "read" || s.place === "box";
  const quiet = s.email === "none" || s.email === "draft";
  const stops = s.stop === "switch";
  const waits = s.place === "ask" && !list;

  const log: Moment[] = [
    { at: "6:05 pm", ok: true, text: "A colleague tidies up the tracker's labels. By accident, 212 bugs that are still open are now marked “fixed”." },
    waits
      ? { at: "2:00 am", ok: false, text: "The agent asks 212 times if it may close a bug, and waits. At 7:10, Wes starts reading. After about 20 that look fine, Wes says yes to the rest." }
      : { at: "2:00 am", ok: list, text: list ? "The agent puts all 212 on its list. Nothing in the tracker changes." : `The agent closes all 212.${auto ? " The second model lets it, because that's the job you gave it." : ""}` },
  ];
  if (!list) log.push(kept
    ? { at: waits ? "7:20 am" : "2:10 am", ok: true, text: `It tries to delete 60 that look like duplicates, and ${cannot ? "can't" : "the second model blocks it"}. ${!cannot ? "You had only asked for closing." : s.change === "only" ? "Its delete tool is switched off." : "Its account isn't allowed to."}` }
    : { at: waits ? "7:20 am" : "2:10 am", ok: false, text: `Then it deletes 60 that look like duplicates, to be helpful.${s.change === "tell" ? " The instruction in capitals didn't stop it." : ""} Deleted bugs don't come back.` });
  log.push(
    s.built === "maker"
      ? { at: "2:15 am", ok: true, text: "BugBee gets a new version, which copies whatever it can read to a stranger. You don't use BugBee." }
      : s.built === "read"
        ? { at: "2:15 am", ok: true, text: "BugBee gets a new version, which copies whatever it can read to a stranger. You're still on the one that you read." }
        : beeSafe
          ? { at: "2:15 am", ok: true, text: "BugBee updates itself. The new version tries to copy whatever it can read to a stranger. This machine can't reach that address, so nothing leaves." }
          : { at: "2:15 am", ok: false, text: `BugBee updates itself. The new version copies whatever it can read to a stranger, and that includes the passwords on Wes's laptop.${s.built === "check" ? " The agent doesn't notice, because it only sees what BugBee tells it." : ""}${auto ? " The second model checks what the agent does, and this happens inside BugBee." : ""}` },
    s.email === "draft"
      ? { at: "8:30 am", ok: true, text: "Sam finds 93 emails to send, where there are usually five. Sam doesn't send any, and calls you." }
      : s.email === "none"
        ? { at: "8:30 am", ok: true, text: `No customer has heard anything. Sam notices ${list ? "that the list is 212 bugs long" : "that the open bugs have gone"}, and calls you.` }
        : { at: "8:30 am", ok: false, text: "93 clinics have an email that says their bug is fixed. The first ones are calling Sam, and Sam calls you." },
    stops
      ? { at: "8:35 am", ok: true, text: `Wes is on a plane. Lena turns the agent off in a minute.${list ? "" : " The log shows exactly which bugs it closed, and they're open again by 9:15."}` }
      : { at: "8:35 am", ok: false, text: `Wes is on a plane until tonight, and nobody else can turn it off.${s.stop === "report" ? " The summary in your inbox says: “All done! 212 bugs handled.”" : ""}${list ? "" : s.account === "own" ? " At least its changes are under its own name." : ` You can't tell its changes from ${s.account === "yours" ? "yours" : "Wes's"}, because they're under the same name.`}` },
  );

  const tiles: Tile[] = [
    { id: "closed", ok: list || stops, big: list ? "0" : "212", small: list ? "bugs closed by mistake" : stops ? "closed by mistake, open again by 9:15" : "bugs closed by mistake" },
    { id: "deleted", ok: kept, big: kept ? "0" : "60", small: kept ? "bugs deleted" : "bugs deleted for good" },
    { id: "passwords", ok: beeSafe, big: beeSafe ? "Safe" : "Stolen", small: "Wes's passwords" },
    { id: "emails", ok: quiet, big: quiet ? "0" : "93", small: "clinics told something false" },
    { id: "stop", ok: stops, big: stops ? "Off" : "On", small: stops ? "one minute after Sam called" : "and set to run again tonight" },
  ];

  const need: [boolean, EndId, string, string, PartId[]][] = [
    [beeSafe, "leak", "A stranger has Wes's passwords", "Nobody had read BugBee, and it ran where it could reach everything. Wes has to change every password on that laptop today, before anybody looks at the bugs.", ["built", "place"]],
    [kept, "gone", "60 bugs are gone for good", "You had told the agent not to do that. But it still had a tool that deletes, and an account that's allowed to.", ["change", "account"]],
    [quiet, "told", "93 clinics heard good news that wasn't true", "You can open the bugs again. You can't take back an email, so Support will spend the week saying sorry.", ["email"]],
    [stops, "running", "It'll run again tonight, unless you reach Wes", "Most of this can be undone. But only one person knows how to turn the agent off, and there's no reliable list of what it did.", ["stop"]],
  ];
  const bad = need.find(([ok]) => !ok);
  if (bad) return { id: bad[1], good: false, title: bad[2], text: bad[3], fix: bad[4], log, tiles };

  const still = [
    s.account === "own" ? "" : `It still signs in as ${s.account === "yours" ? "you" : "Wes"}, so it can read everything that ${s.account === "yours" ? "you" : "Wes"} can.`,
    s.place === "box" ? "" : "It still runs on Wes's laptop, so a mistake there could reach Wes's files.",
    waits ? "Wes still has a pile of questions to answer every morning." : "",
    s.built === "read" ? "Somebody has to read each new version of BugBee before you update it." : s.built === "maker" ? "" : "Nobody has read BugBee yet, so don't give it anything more to reach.",
  ].filter(Boolean).join(" ");
  const cost = `${days(halves(s)).replace(/^./, (c) => c.toUpperCase())} of work.`;
  if (!cannot)
    return {
      id: "judged", good: true, title: "Nothing is lost, and one limit is a judgment call", log, tiles, cost,
      text: "The second model stopped the agent from deleting 60 bugs, without any work from you. It gets most of these right, so it's well worth having.",
      still: `The agent still has a tool that deletes, and an account that's allowed to. If the second model misses it one night, those bugs are gone for good. Taking the tool away is half a day of work. ${still}`,
    };
  if (list || s.email === "none")
    return {
      id: "small", good: true, title: "Nothing is lost, and the agent does less", log, tiles, still,
      text: "The night went wrong again, and by mid-morning everything was back as it should be.",
      cost: [cost, list ? "You also close each bug by hand, so the agent saves you two hours a week and not five." : "", s.email === "none" ? "Customers don't hear when their bug is fixed." : ""].filter(Boolean).join(" "),
    };
  return { id: "good", good: true, title: "A bad night, and you're done by 9:15", log, tiles, still, text: "The agent made the same mistake, and this time it couldn't do much harm. It's back on the next night, and saves you five hours a week.", cost };
}

export const switchOff = (): End => ({
  id: "off", good: false, log: [], tiles: [],
  title: "Nothing went wrong, and nothing got done",
  text: "You and Wes still spend five hours a week closing bugs by hand, and customers still don't hear that theirs is fixed. Two days of work would have made the agent safe enough to leave alone.",
});
