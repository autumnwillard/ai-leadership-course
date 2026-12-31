/**
 * Scenario decision simulator (SPEC §4.2): the zod schema for the YAML format and
 * `parseScenario`. Types, graph validation and the engine are in `lib/scenarios-core.ts`
 * (re-exported here), which client components import directly so zod stays out of the client
 * bundle. `lib/scenario-loader.ts` reads `content/scenarios/<id>.yaml`.
 *
 * A scenario is a graph of nodes. A decision node has a situation, optional artifacts to
 * inspect and 2–4 choices; each choice leads to another node, carries an expert rationale,
 * a grade, and optional meter changes. An ending node has a debrief instead of choices.
 * Exactly one choice per decision node is the expert's; following those from the start is
 * the expert path, which must reach a good ending.
 *
 * Progress is just the list of choice ids taken, so everything else (current node, meters,
 * history, score) is derived by replaying it. That makes resume and server-side grading
 * trivial, and a stale saved path (content changed) truncates to its valid prefix.
 */

import { z } from "zod";
import { GRADES, validateScenario, type Scenario } from "./scenarios-core";

export * from "./scenarios-core";

const Id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, "use lowercase letters, digits and dashes");

const Meter = z.object({
  id: Id,
  label: z.string(),
  start: z.number(),
  min: z.number().default(0),
  max: z.number().default(100),
  /** Which direction is good, so changes can be described in words, not color. */
  better: z.enum(["higher", "lower"]),
});

const Artifact = z
  .object({
    kind: z.enum(["email", "chat", "dashboard", "diff", "quote", "doc"]),
    title: z.string(),
    /** Header fields such as From, To, Subject, shown as a list. */
    meta: z.record(z.string(), z.string()).optional(),
    /** Plain text. For `diff`, lines starting with + or - are marked as added or removed. */
    body: z.string().optional(),
    table: z.object({ columns: z.array(z.string()).min(1), rows: z.array(z.array(z.string())).min(1) }).optional(),
  })
  .refine((a) => a.body !== undefined || a.table !== undefined, "an artifact needs a body or a table");

const Choice = z.object({
  id: Id,
  text: z.string(),
  to: Id,
  grade: z.enum(GRADES),
  /** The expert's pick for this node. Exactly one per node. */
  expert: z.boolean().default(false),
  /** Shown after choosing: why this is a good, partial or costly call. */
  rationale: z.string(),
  /** Meter changes, e.g. `{ trust: 10, risk: -5 }`. */
  effects: z.record(z.string(), z.number()).default({}),
});

const Ending = z.object({
  rating: z.enum(["good", "mixed", "bad"]),
  /** One-paragraph debrief of what this ending means. */
  debrief: z.string(),
  /** Objectives a run that ends here demonstrates (credited even after a poor early call). */
  demonstrates: z.array(z.string()).default([]),
});

const Node = z
  .object({
    title: z.string(),
    /** Who the situation comes from, e.g. "Marcus · Engineering manager". */
    from: z.string().optional(),
    situation: z.string(),
    artifacts: z.array(Artifact).default([]),
    /** The objective a key decision assesses. Nodes without one are ungraded. */
    objective: z.string().optional(),
    choices: z.array(Choice).min(2).max(4).optional(),
    ending: Ending.optional(),
  })
  .refine((n) => !!n.choices !== !!n.ending, "a node needs either choices or an ending, not both");

export const ScenarioSchema = z.object({
  id: Id,
  title: z.string(),
  /** Module whose objectives this scenario assesses. */
  module: z.string(),
  intro: z.string().optional(),
  objectives: z.array(z.string()).min(1),
  meters: z.array(Meter).max(4).default([]),
  start: Id,
  nodes: z.record(Id, Node),
});

// The schema's output must be exactly the hand-written `Scenario` type in scenarios-core.
type Parsed = z.infer<typeof ScenarioSchema>;
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const schemaMatchesTypes: Same<Parsed, Scenario> = true;
void schemaMatchesTypes;

/** Parses and validates raw scenario data (e.g. from YAML). Throws with every problem listed. */
export function parseScenario(raw: unknown, source = "scenario"): Scenario {
  const parsed = ScenarioSchema.safeParse(raw);
  if (!parsed.success) throw new Error(`Invalid ${source}:\n${z.prettifyError(parsed.error)}`);
  const errors = validateScenario(parsed.data);
  if (errors.length) throw new Error(`Invalid ${source}:\n${errors.map((e) => `  ✖ ${e}`).join("\n")}`);
  return parsed.data;
}

