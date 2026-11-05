import { z } from "zod";

/**
 * Scenario decision simulator (SPEC §4.2): format, graph validation and the pure engine.
 * Client-safe (no fs); `lib/scenario-loader.ts` reads `content/scenarios/<id>.yaml`.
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

export const GRADES = ["good", "ok", "poor"] as const;
export type Grade = (typeof GRADES)[number];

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
    /** Who the situation comes from, e.g. "Dana · EM, Support Tools". */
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

export type Scenario = z.infer<typeof ScenarioSchema>;
export type ScenarioNode = Scenario["nodes"][string];
export type ScenarioChoice = NonNullable<ScenarioNode["choices"]>[number];
export type ScenarioArtifact = ScenarioNode["artifacts"][number];
export type ScenarioMeter = Scenario["meters"][number];

/** Every structural problem in a scenario graph, as readable messages. Empty means valid. */
export function validateScenario(s: Scenario): string[] {
  const errors: string[] = [];
  const ids = Object.keys(s.nodes);
  const meters = new Set(s.meters.map((m) => m.id));
  const objectives = new Set(s.objectives);

  if (!s.nodes[s.start]) errors.push(`start node "${s.start}" does not exist`);
  for (const m of s.meters) {
    if (m.min >= m.max) errors.push(`meter "${m.id}": min must be below max`);
    if (m.start < m.min || m.start > m.max) errors.push(`meter "${m.id}": start is outside min..max`);
  }

  for (const [id, node] of Object.entries(s.nodes)) {
    if (node.objective && !objectives.has(node.objective)) {
      errors.push(`node "${id}": objective "${node.objective}" is not in the scenario's objectives`);
    }
    for (const o of node.ending?.demonstrates ?? []) {
      if (!objectives.has(o)) errors.push(`ending "${id}": objective "${o}" is not in the scenario's objectives`);
    }
    if (!node.choices) continue;
    const seen = new Set<string>();
    for (const c of node.choices) {
      if (seen.has(c.id)) errors.push(`node "${id}": duplicate choice id "${c.id}"`);
      seen.add(c.id);
      if (!s.nodes[c.to]) errors.push(`node "${id}", choice "${c.id}": dangling link to "${c.to}"`);
      for (const m of Object.keys(c.effects)) {
        if (!meters.has(m)) errors.push(`node "${id}", choice "${c.id}": unknown meter "${m}"`);
      }
    }
    const experts = node.choices.filter((c) => c.expert).length;
    if (experts !== 1) errors.push(`node "${id}": needs exactly one expert choice, has ${experts}`);
  }
  if (errors.length) return errors;

  // Reachability from the start.
  const reachable = new Set<string>();
  const stack = [s.start];
  while (stack.length) {
    const id = stack.pop()!;
    if (reachable.has(id)) continue;
    reachable.add(id);
    for (const c of s.nodes[id].choices ?? []) stack.push(c.to);
  }
  for (const id of ids) if (!reachable.has(id)) errors.push(`node "${id}" is unreachable from "${s.start}"`);

  // Dead ends: every node must be able to reach an ending (no traps, e.g. a closed loop).
  const canEnd = new Set(ids.filter((id) => s.nodes[id].ending));
  for (let changed = true; changed; ) {
    changed = false;
    for (const id of ids) {
      if (canEnd.has(id)) continue;
      if (s.nodes[id].choices?.some((c) => canEnd.has(c.to))) {
        canEnd.add(id);
        changed = true;
      }
    }
  }
  for (const id of ids) if (!canEnd.has(id)) errors.push(`node "${id}" is a dead end: no path from it reaches an ending`);

  if (!ids.some((id) => s.nodes[id].ending?.rating === "good")) errors.push("there is no good ending");
  if (errors.length) return errors;

  const expert = expertPath(s);
  if (!expert.ended) errors.push("the expert path loops without reaching an ending");
  else if (s.nodes[expert.current].ending?.rating !== "good") {
    errors.push(`the expert path ends at "${expert.current}", which is not a good ending`);
  }
  return errors;
}

/** Parses and validates raw scenario data (e.g. from YAML). Throws with every problem listed. */
export function parseScenario(raw: unknown, source = "scenario"): Scenario {
  const parsed = ScenarioSchema.safeParse(raw);
  if (!parsed.success) throw new Error(`Invalid ${source}:\n${z.prettifyError(parsed.error)}`);
  const errors = validateScenario(parsed.data);
  if (errors.length) throw new Error(`Invalid ${source}:\n${errors.map((e) => `  ✖ ${e}`).join("\n")}`);
  return parsed.data;
}

export type MeterChange = { id: string; label: string; delta: number; value: number; better: boolean };

export type Step = {
  nodeId: string;
  choice: ScenarioChoice;
  expertChoice: ScenarioChoice;
  /** Meter changes this choice actually made (after clamping); zero changes are left out. */
  changes: MeterChange[];
};

export type Replay = {
  steps: Step[];
  /** The node the learner is on now. */
  current: string;
  ended: boolean;
  meters: Record<string, number>;
  /** The choice ids that were valid; shorter than the input if the saved path went stale. */
  picks: string[];
};

export function initialMeters(s: Scenario): Record<string, number> {
  return Object.fromEntries(s.meters.map((m) => [m.id, m.start]));
}

/** Replays a list of choice ids from the start. Stops at the first id that doesn't fit. */
export function replay(s: Scenario, picks: readonly string[]): Replay {
  const meters = initialMeters(s);
  const steps: Step[] = [];
  let current = s.start;
  for (const pick of picks) {
    const node = s.nodes[current];
    const choice = node.choices?.find((c) => c.id === pick);
    if (!choice) break;
    const changes: MeterChange[] = [];
    for (const m of s.meters) {
      const before = meters[m.id];
      const after = Math.min(m.max, Math.max(m.min, before + (choice.effects[m.id] ?? 0)));
      meters[m.id] = after;
      const delta = after - before;
      if (delta) changes.push({ id: m.id, label: m.label, delta, value: after, better: m.better === "higher" ? delta > 0 : delta < 0 });
    }
    steps.push({ nodeId: current, choice, expertChoice: node.choices!.find((c) => c.expert)!, changes });
    current = choice.to;
  }
  return { steps, current, ended: !!s.nodes[current].ending, meters, picks: steps.map((st) => st.choice.id) };
}

/** The expert's route: the expert choice at every node from the start. */
export function expertPath(s: Scenario): Replay {
  const picks: string[] = [];
  const visited = new Set<string>();
  let current = s.start;
  while (s.nodes[current]?.choices && !visited.has(current)) {
    visited.add(current);
    const c = s.nodes[current].choices!.find((x) => x.expert);
    if (!c) break;
    picks.push(c.id);
    current = c.to;
  }
  return replay(s, picks);
}

export type ObjectiveResult = { objective: string; correct: boolean; reason: "good-ending" | "key-decisions" | "missed" };

export type RunScore = {
  ending: string;
  rating: "good" | "mixed" | "bad";
  /** Graded (key) decisions taken on this run. */
  keyDecisions: { nodeId: string; objective: string; grade: Grade }[];
  /** How many of the run's decisions matched the expert's choice at that node. */
  matchedExpert: number;
  decisions: number;
  objectives: ObjectiveResult[];
};

/**
 * Scores a finished run. One result per scenario objective, recorded as one attempt each.
 *
 * The rule: an objective counts as **correct** when either
 * - the run reached a **good** ending that lists the objective in `demonstrates`, or
 * - the learner made at least one key decision on that objective, and **every** key
 *   decision on it was graded `good`.
 * Otherwise it's incorrect (including when the run never reached a key decision for it,
 * which happens when an early poor call ends the scenario).
 */
export function scoreRun(s: Scenario, picks: readonly string[]): RunScore | null {
  const run = replay(s, picks);
  if (!run.ended) return null;
  const ending = s.nodes[run.current].ending!;
  const keyDecisions = run.steps.flatMap((st) => {
    const objective = s.nodes[st.nodeId].objective;
    return objective ? [{ nodeId: st.nodeId, objective, grade: st.choice.grade }] : [];
  });
  const objectives = s.objectives.map((objective): ObjectiveResult => {
    if (ending.rating === "good" && ending.demonstrates.includes(objective)) {
      return { objective, correct: true, reason: "good-ending" };
    }
    const mine = keyDecisions.filter((k) => k.objective === objective);
    if (mine.length && mine.every((k) => k.grade === "good")) return { objective, correct: true, reason: "key-decisions" };
    return { objective, correct: false, reason: "missed" };
  });
  return {
    ending: run.current,
    rating: ending.rating,
    keyDecisions,
    matchedExpert: run.steps.filter((st) => st.choice.expert).length,
    decisions: run.steps.length,
    objectives,
  };
}

/** Words for a meter change, e.g. "Team trust up 10 to 60 (better)". Never color-only. */
export function describeChange(c: MeterChange): string {
  return `${c.label} ${c.delta > 0 ? "up" : "down"} ${Math.abs(c.delta)} to ${c.value} (${c.better ? "better" : "worse"})`;
}
