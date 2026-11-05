import { Bot, Cpu, Scale, TrendingUp } from "lucide-react";

/**
 * Timeline lanes. Colors are diagram-semantic tokens (DESIGN §2.6) used only for the marker
 * and icon; the lane is always named in text too, so color is never the only cue.
 */
export const LANES = {
  models: { label: "Models", Icon: Cpu, border: "border-dx-model", text: "text-dx-model" },
  agents: { label: "Agents and tools", Icon: Bot, border: "border-dx-tool", text: "text-dx-tool" },
  adoption: { label: "Adoption", Icon: TrendingUp, border: "border-dx-output", text: "text-dx-output" },
  rules: { label: "Rules and risk", Icon: Scale, border: "border-dx-context", text: "text-dx-context" },
} as const;

export type Lane = keyof typeof LANES;
export const LANE_IDS = Object.keys(LANES) as Lane[];

export type TimelineEvent = {
  id: string;
  lane: Lane;
  title: string;
  claim: string;
  /** YYYY-MM-DD, or YYYY-MM when only the month is known. */
  when: string;
  source: string;
  sourceTitle: string;
  /** Sourced from press reporting rather than the original. */
  press: boolean;
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "Sep 22, 2026", or "Jul 2026" for a month-only date. Fixed format, so server and client agree. */
export function formatWhen(when: string) {
  const [y, m, d] = when.split("-");
  const month = MONTHS[Number(m) - 1].slice(0, 3);
  return d ? `${month} ${Number(d)}, ${y}` : `${month} ${y}`;
}

/** "September 2026" for a YYYY-MM key. */
export function formatMonth(key: string) {
  const [y, m] = key.split("-");
  return `${MONTHS[Number(m) - 1]} ${y}`;
}
