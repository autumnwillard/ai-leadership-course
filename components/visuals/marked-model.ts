/** One line of a marked page, quoted word for word. Show anything you leave out of it as […]. */
export type MarkedLine = {
  /** The heading it comes under, on the first line of that part. */
  part?: string;
  text: string;
  /** What the evidence says about it. */
  note: string;
  /** The evidence supports this line, so it isn't a problem. */
  ok?: boolean;
};
export type Marked = {
  title: string;
  /** The document's own title. */
  heading: string;
  lines: MarkedLine[];
  /** What to notice once every problem is marked. */
  done: string;
  caption: string;
};

/** The proposal from the U2.8 lab (labs/u2-5-writing/draft-memo.md). */
export const PROPOSAL: Marked = {
  title: "Which of these lines would your readers question?",
  heading: "Q1 proposal: self-serve rescheduling",
  lines: [
    {
      part: "Background",
      text: "[…] when a client needs to move an appointment, the reminder email or text only offers a Cancel link […]",
      note: "Six customers told you this, and all three you interviewed brought it up first.",
      ok: true,
    },
    {
      part: "The problem",
      text: "Rescheduling is our #1 churn driver.",
      note: "Churn means customers leaving. The research covers what customers complain about, not why anyone left. When the company did look at that, in October, a different problem came first: appointments that don't update in Outlook calendars.",
    },
    {
      text: "One customer told us that about 1 in 4 clients who cancel never rebook.",
      note: "It says this came from one customer, and it did. Watch what happens to the number further down.",
      ok: true,
    },
    {
      part: "Proposal",
      text: "Add a \"Pick a new time\" link to every confirmation and reminder, so clients can move their own appointment to any open slot. […]",
      note: "It leaves out what customers asked for. Some want staff to be told when an appointment moves, and one wants to stop changes in the last 24 hours.",
    },
    {
      part: "Impact",
      text: "Recovers 25% of lost bookings across all customers.",
      note: "This is one vet's guess about its own clients, turned into a promise about everybody. Nobody has measured how many bookings are lost, or how many a link would win back. A promise like this caught Gwen out last quarter.",
    },
    {
      text: "Saves front desks around six hours a week each.",
      note: "This is one customer's guess too. An office manager at a law firm said \"maybe six hours a week\". Other offices could spend much more or much less.",
    },
    {
      text: "Directly addresses the top theme in our customer research.",
      note: "More customers brought this up than anything else in the research.",
      ok: true,
    },
    {
      part: "Plan",
      text: "Raj and one designer can ship this in three weeks, starting the first week of January.",
      note: "Lena's estimate is five to seven weeks for one engineer, plus a designer. Raj is fixing the Outlook problem until at least mid-December, and that could run into January.",
    },
    {
      text: "No dependencies on other teams.",
      note: "It has to wait for the Outlook fix. Every time a client moves an appointment, the calendar has to update, and for some Outlook customers it still doesn't.",
    },
    {
      part: "Ask",
      text: "We think it would be worth considering whether self-serve rescheduling could potentially be prioritized for Q1 […]",
      note: "This is what you want Gwen to approve, but it's at the very end, and it's so cautious that Gwen could miss it.",
    },
  ],
  done: "The two biggest numbers each came from a single customer.",
  caption: "The lines are word for word from the lab's draft. […] shows where we left something out.",
};
