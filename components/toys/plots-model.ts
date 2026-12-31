/** "Thirty minutes from six people" (P3.1). Choose what reviewers see, hold one or two reviews, then build. The rest is found out later. */
export type ItemId = "doc" | "one" | "all" | "why" | "out" | "rules" | "look";
export type Item = { id: ItemId; name: string; about: string; mins: number };
export const MINUTES = 30;
export const ITEMS: Item[] = [
  { id: "doc", name: "The 14-page document", about: "Everything you know so far, in writing.", mins: 30 },
  { id: "one", name: "A page to try: ask one neighbor", about: "You choose somebody from a list and ask them to water your plot.", mins: 10 },
  { id: "all", name: "A page to try: ask everybody", about: "You post your dates, and anybody in the garden can say yes.", mins: 10 },
  { id: "why", name: "A note: why you're doing it", about: "A third of the people who give up a plot do it right after a vacation.", mins: 5 },
  { id: "out", name: "A note: what you've ruled out", about: "Sprinklers. Half of the gardens have no tap for them.", mins: 5 },
  { id: "rules", name: "A note: what no page shows", about: "Helpers come on their own, and they can use the hose.", mins: 5 },
  { id: "look", name: "Make the pages look finished", about: "Colors, a logo and drawings of flowers.", mins: 0 },
];
export const minutes = (pack: ItemId[]) => ITEMS.reduce((n, i) => n + (pack.includes(i.id) ? i.mins : 0), 0);
const hasPage = (p: ItemId[]) => p.includes("one") || p.includes("all");

/** What each of the six knows that you don't, or needs to hear. `weeks` is what it costs if it only comes out after people use it. */
export type Who = "faye" | "wren" | "otis" | "kofi" | "hana" | "bruno";
export const PEOPLE: { id: Who; name: string; role: string; weeks: number; late: string }[] = [
  { id: "faye", name: "Faye", role: "answers the phone", weeks: 1, late: "Nobody said yes to 12 of the gardeners, and the app never told them. Their plants dried out." },
  { id: "wren", name: "Wren", role: "has a plot", weeks: 2, late: "" },
  { id: "otis", name: "Otis", role: "looks after the gates", weeks: 2, late: "Helpers couldn't get in, so people passed their own gate codes around. Otis had to change the codes at 40 gardens." },
  { id: "kofi", name: "Kofi", role: "will build it", weeks: 1, late: "Helpers used hoses at three gardens that don't allow them in a dry summer." },
  { id: "hana", name: "Hana", role: "runs the charity", weeks: 1, late: "Hana thought this was about getting fewer phone calls, and had opening hours added to it." },
  { id: "bruno", name: "Bruno", role: "leads the volunteers", weeks: 1, late: "Bruno's volunteers spent a week getting prices for sprinklers, which you'd ruled out last year." },
];

export type Mood = "found" | "sorted" | "apart" | "looks" | "unread" | "nice";
export const MOODS: Record<Mood, string> = {
  found: "Useful",
  sorted: "Settled last time",
  apart: "Pictures something else",
  looks: "Talks about how it looks",
  unread: "Hasn't opened it",
  nice: "Says it's nice",
};
export type Pic = "page" | "pages" | "phone" | "chat" | "gate" | "calendar" | "coins" | "sprinkler" | "none";
export type Reply = { who: Who; mood: Mood; pic: Pic; says: string };
export type Review = { pack: ItemId[]; replies: Reply[] };
export type State = { reviews: Review[]; built: boolean };
export const START: State = { reviews: [], built: false };
export const MAX_REVIEWS = 2;

const found = (s: State) => new Set(s.reviews.flatMap((r) => r.replies.filter((x) => x.mood === "found").map((x) => x.who)));
/** Pages that looked finished got no real reactions, so they can be shown again. */
export const seen = (s: State) => new Set(s.reviews.flatMap((r) => r.pack.filter((i) => i !== "look" && !(r.pack.includes("look") && (i === "one" || i === "all")))));

export const canHold = (pack: ItemId[]) => pack.some((i) => i !== "look") && minutes(pack) <= MINUTES && (!pack.includes("look") || hasPage(pack));

export function hold(s: State, pack: ItemId[]): State {
  const known = found(s), past = seen(s), pretty = pack.includes("look"), doc = pack.includes("doc");
  const pages = (["one", "all"] as const).filter((p) => pack.includes(p) || past.has(p));
  const had = hasPage([...past]);
  const pic = (other: Pic): Pic => (pages.length === 2 ? "pages" : pages.length ? "page" : other);
  const say = (who: Who, mood: Mood, p: Pic, says: string): Reply => ({ who, mood, pic: p, says });
  const reply: Record<Who, () => Reply> = {
    faye: () => hasPage(pack)
      ? pretty ? say("faye", "looks", pic("page"), "I like the green. Could the leaf be a bit bigger?")
        : say("faye", "found", pic("page"), "I asked for help and nobody said yes. My tomatoes would be dead by now, and it still says ‘Request sent’.")
      : doc ? say("faye", "unread", "none", "Sorry, I haven't had time to open it. The phone never stops.")
      : say("faye", "apart", "phone", "So they'd call me, and I'd find somebody? I can't do that in July."),
    wren: () => hasPage(pack)
      ? pretty ? say("wren", "looks", pic("page"), "The flowers are pretty. Is it out already?")
        : pages.length === 2 ? say("wren", "found", "pages", "I don't know my neighbors' names, so I couldn't ask one. And if you ask everybody, I'd think that somebody else will do it. Could it suggest two people whose plots are near mine?")
        : say("wren", "nice", "page", "Nice. I'd say ‘neighbor’ and not ‘helper’.")
      : had ? say("wren", "nice", pic("page"), "I still like the page I tried last time.")
      : doc ? say("wren", "unread", "none", "Is it the long one? I'll read it this weekend.")
      : say("wren", "apart", "chat", "Good idea. We'd all be in one big group chat, right?"),
    otis: () => pack.includes("rules") ? say("otis", "found", pic("gate"), "On their own? Then they need a code for the gate, and every code belongs to one person. I can make one that works for a week.")
      : doc ? say("otis", "unread", "none", "I saw the email. Is there a short version?")
      : say("otis", "apart", "gate", "Fine with me. I suppose the site leader will be there to let the helper in."),
    kofi: () => pack.includes("rules") ? say("kofi", "found", pic("calendar"), "You've written that helpers can use the hose. Three of the gardens don't allow hoses in a dry summer, so I'll have to show that.")
      : doc ? say("kofi", "found", pic("calendar"), "I read it all. Page 9 says that helpers can use the hose, and three of the gardens don't allow that in a dry summer.")
      : pages.length ? say("kofi", "nice", pic("page"), "That's clear. I can build that.")
      : say("kofi", "apart", "calendar", "So it's a calendar, and people put their names on days? I can build that."),
    hana: () => pretty ? say("hana", "looks", pic("page"), "It's finished! I've just told all 40 gardens that they'll have it on Monday.")
      : pack.includes("why") ? say("hana", "found", pic("coins"), "I didn't know that we lose so many people after a vacation. Then this comes first.")
      : doc ? say("hana", "found", pic("coins"), "I read the first two pages. I didn't know that we lose so many people after a vacation. How much do we pay the helpers?")
      : say("hana", "apart", pic("coins"), "Good, we'll get fewer phone calls. Can it show our opening hours too?"),
    bruno: () => pack.includes("out") ? say("bruno", "found", pic("sprinkler"), "I was going to ask about sprinklers, and you've already looked into it. Let's go on.")
      : doc ? say("bruno", "apart", "sprinkler", "I got to page 6. Why don't we put in sprinklers? I'll ask my volunteers to find out what they cost.")
      : say("bruno", "apart", "sprinkler", "Why don't we just put in sprinklers? I'll ask my volunteers to find out what they cost."),
  };
  const replies = PEOPLE.map(({ id }): Reply => {
    if (known.has(id) && !(id === "hana" && pretty)) return { who: id, mood: "sorted", pic: pic("none"), says: "Nothing new from me." };
    return reply[id]();
  });
  return { ...s, reviews: [...s.reviews, { pack, replies }] };
}

export const BUILD = 3;
export const LIMIT = 5;
export type Late = { title: string; text: string; weeks: number };
export type Kind = "once" | "twice" | "finished" | "words" | "single" | "rules" | "slow";

/** What happens after you start building: everything nobody told you comes out while people use it. */
export function ending(s: State) {
  const known = found(s), past = seen(s);
  const packs = s.reviews.map((r) => r.pack);
  const page = past.has("one") || past.has("all");
  const late: Late[] = [];
  if (packs.some((p) => p.includes("look"))) late.push({ title: "It was announced too early", text: "Hana had told 40 gardens that it was ready. You spent a week answering people who couldn't find it.", weeks: 1 });
  if (packs[0]?.includes("doc")) late.push({ title: "Two pictures of one document", text: "Kofi pictured a calendar, and Hana pictured helpers who get paid. It took a week to notice, because both had agreed to the same 14 pages.", weeks: 1 });
  for (const p of PEOPLE) {
    if (known.has(p.id)) continue;
    const text = p.id !== "wren" ? p.late
      : past.has("all") && !past.has("one") ? "Hardly anybody answered a post to the whole garden. Everybody thought that somebody else would."
      : "Most gardeners don't know their neighbors' names, so they had nobody to ask.";
    late.push({ title: `${p.name} could have told you`, text, weeks: p.weeks });
  }
  const redo = late.reduce((n, l) => n + l.weeks, 0), reviews = s.reviews.length, weeks = reviews + BUILD + redo;
  const won = weeks <= LIMIT;
  const kind: Kind = won ? (reviews === 1 ? "once" : "twice")
    : packs.some((p) => p.includes("look")) ? "finished"
    : !page ? "words"
    : !(past.has("one") && past.has("all")) ? "single"
    : !past.has("rules") ? "rules" : "slow";
  return { kind, won, weeks, reviews, redo, late };
}

/* --- "When would you find out?" (P3.1): the same surprise under two plans. */
export const PLANS = [
  { id: "all", name: "Agree on all of it, then build all of it", blocks: [["Write it", 2], ["Agree", 1], ["Build all of it", 4], ["Everybody uses it", 1]] },
  { id: "part", name: "Try it, build a part, then decide again", blocks: [["Try pages", 1], ["Agree", 1], ["Build a part", 2], ["One garden uses it", 1], ["Build the rest", 2], ["Everybody uses it", 1]] },
] as const;
export const SURPRISES = [
  { id: "ask", name: "Nobody knows who to ask", at: [8, 1], says: "The first plan finds out in week 8, when all of it has been built. The second finds out in week 1, because Wren tries the page and gets stuck." },
  { id: "forget", name: "Helpers forget to come", at: [8, 5], says: "Nobody forgets in a 10-minute test, so the pages can't show you this. One garden can, in week 5. By then you've built a part of it, and you can add a reminder before you build the rest." },
  { id: "old", name: "The app can't share a plot", at: [4, 3], says: "Kofi finds out when the building starts: the app can only keep one name for each plot. The page only looked as if it could do it. Both plans find this out late. If Kofi had spent a day on the hardest part in week 1, you'd have known then." },
] as const;
export type SurpriseId = (typeof SURPRISES)[number]["id"];
