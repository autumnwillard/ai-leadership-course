/** "Keep six teams on one setup" (L1.3). Choose how a shared setup travels, who looks after it, how it changes and what goes in, then live with it for six months. */
export type TeamId = "sales" | "support" | "training" | "product" | "marketing" | "finance";
export type Spread = "copy" | "folder" | "auto";
export type Keeper = "spare" | "one" | "two";
export type Test = "all" | "first" | "agree";
export type Inside = "any" | "most" | "none";
export type Choices = { spread: Spread; keeper: Keeper; test: Test; inside: Inside };

export const MONTHS = 6;
export const NEED = 30;
export const LIMIT = 6;
/** Lines in the setup at first, and where agents begin to miss some of them. */
export const LINES = 30;
export const TOO_LONG = 100;

/** In the order they're drawn. `keeps` is somebody on the team who can repair their own copy. */
export const TEAMS: { id: TeamId; name: string; opens?: true; keeps?: true }[] = [
  { id: "support", name: "Support", opens: true },
  { id: "marketing", name: "Marketing" },
  { id: "product", name: "Product", opens: true, keeps: true },
  { id: "sales", name: "Sales", opens: true, keeps: true },
  { id: "finance", name: "Finance" },
  { id: "training", name: "Training" },
];
export const nameOf = (id: TeamId) => TEAMS.find((t) => t.id === id)!.name;

type Option<T> = { id: T; name: string; once?: number; monthly?: number };
export const SPREAD: Option<Spread>[] = [{ id: "copy", name: "Everybody gets a copy" }, { id: "folder", name: "It's in a shared folder", once: 1 }, { id: "auto", name: "It updates itself", once: 3 }];
export const KEEPER: Option<Keeper>[] = [{ id: "spare", name: "Theo, in spare moments" }, { id: "one", name: "One person, with time for it", monthly: 1 }, { id: "two", name: "Two people, with time for it", monthly: 2 }];
export const TEST: Option<Test>[] = [{ id: "all", name: "Everybody at once" }, { id: "first", name: "One team for a week", monthly: 1 }, { id: "agree", name: "All six teams, to approve", monthly: 2 }];
export const INSIDE: Option<Inside>[] = [{ id: "any", name: "Anything a team asks for" }, { id: "most", name: "What most teams need", monthly: 1 }, { id: "none", name: "Nothing new" }];

/** How it goes if nobody decides anything. */
export const START: Choices = { spread: "copy", keeper: "spare", test: "all", inside: "any" };

/** The month in which each thing happens. The ticket system always changes right after Theo leaves. */
export const HALVES = [
  { bad: 3, leaves: 4, moved: 5 },
  { leaves: 2, moved: 3, bad: 5 },
  { leaves: 3, moved: 4, bad: 5 },
];

/** shared: has today's version. own: a copy it changes itself. old: fetched once from the folder. out: doesn't use it. */
export type Mode = "shared" | "own" | "old" | "out";
export type Cause = "bad" | "broken" | "long";
export type Team = { mode: Mode; /** How far from the others it has drifted. */ drift: number; broken: boolean; bad: boolean; quit: boolean; /** Wrong briefs this month. */ wrong: number };
export type News = { tone: "teal" | "amber" | "red" | "azure"; title: string; text: string };
export type State = {
  month: number;
  teams: Record<TeamId, Team>;
  lines: number;
  master: { broken: boolean; bad: boolean };
  /** The bad line is waiting for all six teams to approve it. */
  waiting: boolean;
  /** Full months that somebody new has spent learning it since Theo left. */
  learned: number;
  left: boolean;
  knows: boolean;
  paid: { folder: boolean; auto: boolean };
  saved: number;
  spent: number;
  wrong: Record<Cause, number>;
  choices: Choices | null;
  news: News[];
};

const each = (of: (id: TeamId) => Team) => Object.fromEntries(TEAMS.map((t) => [t.id, of(t.id)])) as Record<TeamId, Team>;
export const BEGIN: State = {
  month: 0, teams: each(() => ({ mode: "out", drift: 0, broken: false, bad: false, quit: false, wrong: 0 })), lines: LINES, master: { broken: false, bad: false },
  waiting: false, learned: 0, left: false, knows: true, paid: { folder: false, auto: false }, saved: 0, spent: 0, wrong: { bad: 0, broken: 0, long: 0 }, choices: null, news: [],
};
export const wrongIn = (s: State) => s.wrong.bad + s.wrong.broken + s.wrong.long;
export const usingIn = (s: State, ...modes: Mode[]) => TEAMS.filter((t) => modes.includes(s.teams[t.id].mode)).map((t) => t.id);
export const costNow = (s: State, c: Choices) => {
  const monthly = [KEEPER.find((o) => o.id === c.keeper)!, TEST.find((o) => o.id === c.test)!, INSIDE.find((o) => o.id === c.inside)!].reduce((n, o) => n + (o.monthly ?? 0), 0);
  return monthly + (c.spread !== "copy" && !s.paid[c.spread] ? SPREAD.find((o) => o.id === c.spread)!.once! : 0);
};
export const listOf = (ids: TeamId[]) => {
  const names = ids.map(nameOf);
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
};

/** One month. */
export function next(before: State, c: Choices, half: number): State {
  const s: State = structuredClone(before);
  const h = HALVES[half % HALVES.length];
  const m = (s.month += 1);
  const news: News[] = [];
  const say = (tone: News["tone"], title: string, text: string) => news.push({ tone, title, text });
  const team = (id: TeamId) => s.teams[id];
  const was = before.choices?.spread;
  s.choices = c;
  s.spent += costNow(before, c);
  if (c.spread !== "copy") s.paid[c.spread] = true;

  // Who knows it well enough to change it. "quick" has time for it, "slow" gets to it next month.
  if (m === h.leaves) {
    s.left = true;
    s.knows = c.keeper === "two" && m > 1 && before.choices?.keeper === "two";
  }
  if (s.left && !s.knows && s.learned > 0) s.knows = true;
  if (s.left && !s.knows && m > h.leaves && c.keeper !== "spare") s.learned += 1;
  const who = s.left && (!s.knows || c.keeper === "spare") ? "nobody" : c.keeper === "spare" ? "slow" : "quick";

  // How it reaches the teams.
  if (was !== c.spread) {
    for (const t of TEAMS) {
      const x = team(t.id);
      if (x.quit) continue;
      if (c.spread === "auto") Object.assign(x, { mode: "shared", drift: 0, broken: s.master.broken, bad: s.master.bad });
      else if (c.spread === "folder" && m === 1) x.mode = t.opens ? "old" : "out";
      else if (c.spread === "folder" && x.mode === "shared") x.mode = "old";
      else if (c.spread === "copy" && x.mode !== "own") Object.assign(x, { mode: "own", broken: s.master.broken, bad: s.master.bad });
    }
    if (m === 1) {
      if (c.spread === "copy") say("teal", "All six teams have it", "You sent everybody the files, and they're all using them. Each team has started to change a line or two in its own copy.");
      if (c.spread === "folder") say("amber", "Three teams have it", "You posted a link to the folder. Support, Product and Sales opened it. The other three meant to.");
      if (c.spread === "auto") say("teal", "All six teams have it", "It took three days to set up. The next time anybody started an agent, the setup was there.");
    } else {
      if (c.spread === "auto") say("teal", "Everybody is back on one version", "Whatever teams had changed in their own copies is gone, and some of them miss it.");
      if (c.spread === "copy") say("amber", "Now each team has its own copy", "From here on, a change that you make stays with you.");
      if (c.spread === "folder") say("amber", "It's in a folder now", "Teams have to remember to look there for anything new.");
    }
  }

  // Repairs from last month that somebody has got to by now. A change that all six approve takes a month.
  const fixes = () => {
    s.master.broken = s.master.bad = false;
    for (const t of TEAMS) {
      const x = team(t.id);
      if (x.mode === "shared" || (x.mode === "old" && t.id === "product")) x.broken = x.bad = false;
    }
  };
  if ((s.master.broken || s.master.bad) && who !== "nobody") {
    const what = s.master.broken ? "the new address for the tickets" : "the line about closed tickets";
    fixes();
    if (c.spread === "auto") say("teal", "The fix went out", `${s.left ? "Somebody" : "Theo"} finally corrected ${what}, and all the teams that still use it got it the same day.`);
    if (c.spread === "folder") say("amber", "The fix is in the folder", `${s.left ? "Somebody" : "Theo"} corrected ${what}. Only Product went to look.`);
  }

  // Asking for more.
  if (c.inside === "any") s.lines += 20;
  else if (s.lines > LINES + 10 && c.inside === "most") {
    say("teal", "It's short again", `Your keeper took out ${s.lines - LINES - 10} lines that only one team used, or nobody did.`);
    s.lines = LINES + 10;
  } else if (c.inside === "most") s.lines = LINES + 10;
  if (c.inside === "none" && c.spread === "auto" && (m === 2 || m === 4)) {
    const id: TeamId = m === 2 ? "support" : "sales";
    if (team(id).mode === "shared") {
      team(id).mode = "own";
      say("amber", `${nameOf(id)} went its own way`, `${nameOf(id)} asked for ${id === "support" ? "a line about outages" : "a line about contracts"}, and you said nothing new goes in. So they took a copy and added it there. They look after that copy themselves now.`);
    }
  }

  // The line that sounded sensible.
  const spreadBad = () => {
    s.master.bad = true;
    for (const t of TEAMS) if (team(t.id).mode === "shared" || (team(t.id).mode === "old" && t.id === "product")) team(t.id).bad = true;
  };
  const ASK = "Support asked for one more line: “Leave out closed tickets, to keep it short.”";
  let caught = false;
  if (s.waiting && c.spread !== "copy") {
    s.waiting = false;
    spreadBad();
    say("red", "Six teams approved a bad line", `${ASK} All six read it and said it looked fine, and nobody tried it. But Support closes a ticket when it's a repeat, so clinics with the oldest problems now look happy.`);
  }
  if (m === h.bad) {
    if (c.spread === "copy") {
      const id = (["support", "sales", "product"] as const).find((t) => team(t).mode === "own" && !team(t).broken);
      if (id) {
        team(id).bad = true;
        say("red", `${nameOf(id)} added a line to its own copy`, "“Leave out closed tickets, to keep it short.” But a ticket is also closed when it's a repeat, so clinics with the oldest problems now look happy. No other team has seen the line, so nobody has told them.");
      }
    } else if (c.inside === "none") say("azure", "You said no to a line", `${ASK} You're not adding anything, so it didn't go in. It would have hidden the clinics with the oldest problems, and nobody ever noticed that.`);
    else if (who === "nobody") say("azure", "A request is waiting", `${ASK} There's nobody who can add it.`);
    else if (c.test === "first") {
      caught = true;
      say("teal", "One team caught a bad line", `${ASK} Product tried it for a week, and a clinic with nine complaints came out as happy, because repeats get closed. One wrong brief, and the line never reached the others.`);
    } else if (c.test === "agree") {
      s.waiting = true;
      say("azure", "A line is waiting for approval", `${ASK} You've sent it to all six teams. Four have answered so far.`);
    } else {
      spreadBad();
      say("red", c.spread === "auto" ? "A bad line reached everybody" : "A bad line is in the folder", `${ASK} It sounded sensible. But a ticket is also closed when it's a repeat, so clinics with the oldest problems came out as happy. ${who === "quick" ? "You took it out again after a week." : "Theo hasn't had time to look at it."}`);
    }
  }

  // Theo leaves, and then the tickets move to a new address.
  if (m === h.leaves) {
    if (who === "nobody") say("amber", "Theo has moved to another team", c.keeper === "spare" ? "They promised to help when they can. Nobody else knows how the setup works." : "Nobody else knows how the setup works. Whoever takes over will need a month to learn it.");
    else say("teal", "Theo has moved to another team", "Priya has been looking after the setup with Theo, so nothing stopped. Raj is learning it now.");
  }
  const crash = m === h.moved;
  if (crash) {
    s.master.broken = true;
    for (const t of TEAMS) {
      const x = team(t.id);
      x.broken = x.mode !== "out" && !(x.mode === "own" && t.keeps);
    }
    const what = "Support's tickets have moved to a new system. The setup still looks in the old one, so its briefs say that no clinic has a problem.";
    if (c.spread === "copy") say("red", "The tickets moved", `${what} Product and Sales repaired their copies. The others have nobody who can.`);
    else if (c.spread === "folder") say("red", "The tickets moved", `${what} ${who === "nobody" ? "Nobody can repair it." : "A repaired version is in the folder, but only Product went to look."}`);
    else if (who === "nobody") say("red", "The tickets moved", `${what} Nobody can repair it.`);
    else if (c.test === "agree") say("red", "The tickets moved", `${what} The repair took an hour. Now it's waiting for all six teams to approve it.`);
    else if (who === "slow") say("red", "The tickets moved", `${what} Theo will look at it when there's time.`);
    else say("teal", "The tickets moved", `${what} It was repaired within two days, once for everybody.`);
  }

  // What the month was worth.
  const quickly = who === "quick" && c.test !== "agree";
  const add = (id: TeamId, cause: Cause, n: number) => {
    team(id).wrong += n;
    s.wrong[cause] += n;
  };
  for (const t of TEAMS) team(t.id).wrong = 0;
  if (caught) add("product", "bad", 1);
  if (crash && quickly && c.spread === "auto") (["marketing", "finance", "training"] as const).forEach((id) => team(id).mode === "shared" && add(id, "broken", 1));
  for (const t of TEAMS) {
    const x = team(t.id);
    if (x.mode === "out") continue;
    const reached = x.mode === "shared" || (x.mode === "old" && t.id === "product");
    const repaired = quickly && reached;
    let worth = x.mode === "own" && m > 1 ? 1 : 2;
    if (x.broken && !(crash && repaired)) {
      worth = 0;
      add(t.id, "broken", x.mode === "own" ? 3 : 2); // Nobody else tells you about your own copy.
    } else {
      if (crash) worth -= 1;
      if (x.bad) add(t.id, "bad", 2);
      if (x.mode !== "own" && s.lines >= TOO_LONG && x.mode === "shared") {
        worth = Math.min(worth, 1);
        add(t.id, "long", 1);
      }
    }
    s.saved += worth;
    if (x.mode === "own") x.drift += 1;
  }
  if (c.spread === "auto" && s.lines >= TOO_LONG && before.lines < TOO_LONG) say("red", "It's too long now", `The setup has ${s.lines} lines. Agents have begun to miss some of them, and it's a different one each time.`);
  if (quickly && (crash || s.master.bad)) fixes();

  // Teams that had nothing but trouble for a month stop using it.
  const gone: TeamId[] = [];
  for (const t of TEAMS) {
    const x = team(t.id);
    const patient = x.mode === "shared" && crash && t.id !== "marketing" && t.id !== "finance";
    if (x.broken && x.mode !== "out" && !patient) {
      Object.assign(x, { mode: "out", quit: true, broken: false, bad: false });
      gone.push(t.id);
    }
  }
  if (gone.length) say("red", gone.length > 1 ? `${gone.length} teams gave up on it` : "One team gave up on it", `${listOf(gone)} had a month of briefs that they couldn't trust, so they've stopped using the setup.`);
  if (!news.length)
    say("azure", "A quiet month", c.spread === "copy" ? "The teams that still use it changed something in their own copies again, and nobody told the others." : c.spread === "folder" ? "The folder has a newer version in it. Nobody has opened it." : c.inside === "any" ? `Three more requests went in. The setup has ${s.lines} lines now.` : `Nothing went wrong. ${usingIn(s, "shared").length} teams use the same version.`);
  s.news = news;
  return s;
}

export const play = (plan: Choices[], half: number) => plan.reduce((s, c) => next(s, c, half), BEGIN);

export type Kind = "all" | "small" | "copies" | "folder" | "bad" | "broken" | "waited" | "long" | "cost";
export function ending(s: State) {
  const wrong = wrongIn(s), net = s.saved - s.spent;
  const won = wrong <= LIMIT && net >= NEED;
  const worst = (["broken", "bad", "long"] as const).reduce((a, b) => (s.wrong[b] > s.wrong[a] ? b : a));
  let kind: Kind;
  if (won) kind = usingIn(s, "shared").length === TEAMS.length ? "all" : "small";
  else if (s.choices?.spread === "copy") kind = "copies";
  else if (s.choices?.spread === "folder") kind = "folder";
  else if (wrong <= LIMIT) kind = "cost";
  else kind = worst === "broken" && s.choices?.test === "agree" ? "waited" : worst;
  return { kind, won, net, wrong, saved: s.saved, spent: s.spent };
}
