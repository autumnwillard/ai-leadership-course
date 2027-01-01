import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

// The U1.2 lab: the numbers the lesson gives come out of the tickets, and what Lena said isn't in any file.
const read = (f: string) => readFileSync(f, "utf8");
const lab = "labs/u1-2-goal-and-check";
const lesson = read("content/modules/u1-agent-craft/02-goal-a-way-to-check-it.mdx");
const tickets = read(`${lab}/feedback/tickets.csv`)
  .trim()
  .split("\n")
  .slice(1)
  .map((l) => {
    const [id, , account, , dollars, renewal, calendar, status] = l.split(",");
    return { id, account, dollars: +dollars, renewal, calendar, status };
  });
const customers = (rows: typeof tickets) => [...new Map(rows.map((t) => [t.account, t])).values()];
const pay = (rows: typeof tickets) => `$${rows.reduce((n, t) => n + t.dollars, 0).toLocaleString("en-US")}`;

test("the lesson's totals match the tickets", () => {
  const open = tickets.filter((t) => t.calendar === "outlook" && t.status === "open");
  const all = customers(open);
  const left = all.filter((t) => ["Brightpath Clinics", "Meridian Realty"].includes(t.account));
  const helped = all.filter((t) => !left.includes(t));
  expect([tickets.length, open.length, all.length, helped.length]).toEqual([14, 11, 7, 5]);
  expect([pay(all), pay(helped), pay(left)]).toEqual(["$166,800", "$46,800", "$120,000"]);
  for (const said of [pay(all), pay(helped), pay(left)]) expect(lesson).toContain(said);
});

test("Sam's list has three customers, once Oakline is taken off", () => {
  const due = customers(tickets.filter((t) => t.status === "open" && t.renewal <= "2027-03-31")).map((t) => t.account);
  expect(due.filter((a) => a !== "Oakline Salons")).toEqual(["Northwind Dental", "Brightpath Clinics", "Harbor Physio"]);
});

test("no file in the lab says who the fix doesn't help", () => {
  for (const f of ["CLAUDE.md", "context.md", "feedback/tickets.csv", "feedback/exit-survey.md", "feedback/sales-notes.md"])
    expect(read(`${lab}/${f}`)).not.toMatch(/2016|own (mail )?server/i);
});
