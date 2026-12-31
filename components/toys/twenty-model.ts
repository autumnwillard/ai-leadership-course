/** "Price one order twenty times" (J3.1). AI works it out each time, or a small program that AI wrote once does. */
import { RULE, total } from "./chain-model";

export const TIMES = 20;
export const ORDER = { blue: 5, goat: 10 };
export const RIGHT = total(ORDER);
const SUM = 180;

/** The program, in plain words. The second rule doesn't match the price list, which says "$180 or more". */
export const RULES = [
  { text: "Multiply each cheese by its price, and add it all up.", reply: "This rule matches the price list. The AI changed nothing." },
  { text: "If that comes to more than $180, take off 10%.", fixed: "If that comes to $180 or more, take off 10%." },
  { text: "Add $8 for the van.", reply: "This rule matches the price list. The AI changed nothing." },
];

export function programPrice(fixed: boolean, sum = SUM) {
  const discount = fixed ? sum >= RULE.from : sum > RULE.from;
  return (discount ? sum * (1 - RULE.off) : sum) + RULE.van;
}

/** Forgot the discount, took it off the van as well, forgot the van. */
const SLIPS = [SUM + RULE.van, (SUM + RULE.van) * (1 - RULE.off), SUM * (1 - RULE.off)];
/** Twenty answers from AI. The slips land somewhere else in every round, and being told to be careful only makes them rarer. */
export function askAI(round: number, careful: boolean) {
  const answers = Array<number>(TIMES).fill(RIGHT);
  answers[(round * 7 + 4) % TIMES] = SLIPS[round % SLIPS.length];
  if (!careful) answers[(round * 7 + 13) % TIMES] = SLIPS[(round + 1) % SLIPS.length];
  return answers;
}
