/** "Keep the account above water" (P5.5). One five-seat account for a month, with the lesson's invented numbers. */
export const SEATS = 5;
export const SEAT_PRICE = 12;
export const SEAT_OTHER = 4;
export const PAYS = SEATS * SEAT_PRICE;
export const OTHER = SEATS * SEAT_OTHER;

export const MIN_USE = 20;
export const MAX_USE = 150;
export const MIN_CAP = 40;
/** The cap dial at the far right means no cap at all. */
export const NO_CAP = MAX_USE;
/** The goal: turn away no more than this share of a heavy user's questions. */
export const MAX_REFUSED = 0.2;

export type Tier = "same" | "mixed";
/** The cheaper tier takes the 70% that are simple how-tos, at 40% of the cost. */
const TIER_COST: Record<Tier, number> = { same: 1, mixed: 0.3 + 0.7 * 0.4 };

/** Dollars a question: heavier users have longer conversations. The lesson gives the values at 20, 60 and 150. */
export function perQuestion(use: number) {
  return use <= 60 ? 0.05 + ((use - 20) / 40) * 0.01 : 0.06 + ((use - 60) / 90) * 0.04;
}

export function month(use: number, tier: Tier, cap: number) {
  const answered = Math.min(use, cap);
  const ai = SEATS * answered * perQuestion(use) * TIER_COST[tier];
  return { answered, refused: use - answered, ai, cost: OTHER + ai, left: PAYS - OTHER - ai };
}

/** The setup has to hold for the heaviest user, whatever the usage dial says now. */
export function judge(tier: Tier, cap: number) {
  const heavy = month(MAX_USE, tier, cap);
  const pays = heavy.left >= 0;
  const open = heavy.refused / MAX_USE <= MAX_REFUSED;
  return { pays, open, won: pays && open };
}
