import { globSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { parse } from "yaml";
import { JOBS } from "@/components/toys/dials-model";
import { PEOPLE } from "@/components/toys/larkspur-toy";
import { ACCOUNTS } from "@/components/visuals/p5";

// Larkspur's shared numbers and people, checked against content/data/larkspur.yaml.
const read = (file: string) => readFileSync(file, "utf8");
const facts = parse(read("content/data/larkspur.yaml"));
const lesson = (dir: string, n: string) => read(globSync(`content/modules/${dir}-*/${n}-*.mdx`)[0]);
const csv = (file: string) => read(file).trim().split("\n").slice(1).map((line) => line.split(","));
const num = (n: number) => n.toLocaleString("en-US");
const total = (of: (a: (typeof ACCOUNTS)[number]) => number) => ACCOUNTS.reduce((sum, a) => sum + of(a), 0);

test("P5.5's accounts add up to every customer, seat and dollar", () => {
  const { accounts, bill, per_seat, lost_on_heavy } = facts.help_assistant;
  expect(Object.fromEntries(ACCOUNTS.map((a) => [a.kind, a.n]))).toEqual(accounts);
  expect(total((a) => a.n)).toBe(facts.customers.total);
  expect(total((a) => a.n * a.seats)).toBe(facts.customers.seats);
  expect(total((a) => a.bill)).toBe(bill);
  expect(bill / facts.customers.seats).toBeCloseTo(per_seat);
  // Each seat has $8 left to pay for AI.
  for (const a of ACCOUNTS) expect(a.left).toBe(a.seats * 8 - a.bill / a.n);
  const heavy = ACCOUNTS.find((a) => a.kind === "heavy")!;
  expect(-heavy.left * heavy.n).toBe(lost_on_heavy);
  const text = lesson("p5", "05");
  for (const said of [`${num(facts.customers.total)} customers`, `$${num(bill)}`, `$${per_seat}`, `$${num(lost_on_heavy)}`, `$${facts.plans.Team.price} a month`])
    expect(text).toContain(said);
});

test("P5.7 uses the same bill, tickets and customers", () => {
  const { how_to_with, how_to_without, cost_of_a_ticket } = facts.six_weeks;
  const text = lesson("p5", "07");
  for (const said of [`${num(facts.customers.total)} customers`, `$${num(facts.help_assistant.bill)}`, `${num(facts.messages.support_tickets_a_month)} requests a month`, `to ${how_to_with}`, `difference of ${how_to_without - how_to_with} tickets`, `at $${cost_of_a_ticket} each`])
    expect(text).toContain(said);
});

test("P5.7 counts the new customers, the upkeep and what's left the same way everywhere", () => {
  const { new_customers, finished, left_per_seat, first_year, upkeep, change, cost_of_a_ticket } = facts.six_weeks;
  // Without the assistant, as many give up during setup as anywhere else in the course.
  const { sign_ups, give_up_in_setup } = facts.self_serve_a_month;
  expect(1 - finished.without / new_customers).toBeCloseTo(give_up_in_setup / sign_ups);
  const seats = facts.customers.seats / facts.customers.total;
  expect(first_year).toBe(seats * left_per_seat * 12);
  for (const a of ACCOUNTS) expect(a.left + a.bill / a.n).toBe(a.seats * left_per_seat);
  // A day a week costs `upkeep` a month, so three weeks of five days is about `change`.
  expect(Math.round(((upkeep * 12) / 52) * 15 / 1000) * 1000).toBe(change);
  const more = ((finished.with - finished.without) * 2) / 3;
  const tickets = new_customers * 2 * cost_of_a_ticket;
  const left = tickets + more * first_year - 1440 - upkeep;
  const text = lesson("p5", "07");
  for (const said of [`${finished.with} of the ${new_customers} had finished, against ${finished.without} of the ${new_customers}`, `$${first_year}`, `$${num(tickets)}`, `${more} more customers who finish setup`, `$${num(more * first_year)}`, `−$${num(upkeep)}`, `**$${num(left)}**`, `$${num(more * first_year - left)} a month short`, `$${num(change)} of an engineer's time`, `${Math.round((finished.with / new_customers) * 100)}% of new customers finish setup instead of ${Math.round((finished.without / new_customers) * 100)}%`])
    expect(text).toContain(said);
  // The goal in the model answer still pays for itself.
  const joined = (new_customers * 2) / 3;
  const extra = joined * 0.75 - joined * (finished.without / new_customers);
  expect(tickets + extra * first_year - 1440 - upkeep).toBeGreaterThan(0);
});

test("the plans cost the same in every lab", () => {
  const plans = csv("labs/u1-4-review-output-fast/baseline/plans.csv").map(([name, price, , seats]) => [name, { price: +price, seats: +seats || seats }]);
  expect(Object.fromEntries(plans)).toEqual(facts.plans);
  const table = read("labs/u2-8-shorten/reference/plans.md").split("\n").filter((l) => l.startsWith("|"));
  const cells = (line: string) => line.split("|").slice(2, 5).map((c) => c.trim());
  expect(cells(table[0])).toEqual(Object.keys(facts.plans));
  expect(cells(table.find((l) => l.startsWith("| Price"))!)).toEqual(Object.values<{ price: number }>(facts.plans).map((p) => `$${p.price}`));
});

test("the named accounts are the ones on the team drive", () => {
  const rows = csv("labs/u2-3-mcp-in-practice/team-drive/customers/accounts.csv");
  expect({ count: rows.length, dollars_a_year: rows.reduce((sum, r) => sum + +r[2], 0) }).toEqual(facts.named_accounts);
});

test("message volumes match", () => {
  const { messages, customers } = facts;
  const perMonth = Object.fromEntries(JOBS.map((j) => [j.id, j.perMonth]));
  expect(perMonth.label).toBe(messages.help_chat_a_month);
  expect(perMonth.summary).toBe(customers.total);
  const tickets = num(messages.support_tickets_a_month);
  expect(lesson("j3", "04")).toContain(`${tickets} requests a month`);
  expect(read("content/scenarios/j3-support-autoreply.yaml")).toContain(`${tickets} a month`);
  expect(lesson("j1", "03")).toContain(`${customers.clinics} clinics`);
  expect(lesson("p2", "04")).toContain(`${messages.product_team_a_day} messages a day`);
});

test("nobody changes jobs between lessons", () => {
  const people: Record<string, { is: string }> = facts.people;
  // "Dana (Design)", "Marcus · Engineering manager" and "Jordan, who works in Sales".
  const job = new RegExp(
    `\\b(${Object.keys(people).join("|")})(?:\\*\\*)?(?: \\(([^)\\n]+)\\)| · ([^"\\n]+)|, ((?:who (?:runs|leads|works)|the|an?|another|one of|from|in) [^,.:"\\n*]+))`,
    "g",
  );
  // Review cards and quizzes are about other companies, so a Theo or a Dana there can be anyone.
  const files = ["content/modules/**/*.mdx", "content/scenarios/*.yaml", "labs/**/*.md"].flatMap((p) => globSync(p));
  const said = files.flatMap((file) => [...read(file).matchAll(job)].map((m) => ({ file, name: m[1], as: m[2] ?? m[3] ?? m[4] })));
  expect(said.length).toBeGreaterThan(100);
  expect(said.filter((s) => !new RegExp(people[s.name].is, "i").test(s.as))).toEqual([]);
  for (const p of PEOPLE) expect(p.role).toMatch(new RegExp(people[p.name].is, "i"));
});
