/** "Would you have known?" (J5.3). Four rules that an agent wrote for a waitlist, and one evening when they do something odd. Hours count from 8 pm. */
export const RULES = [
  "When somebody cancels, look for people on the waitlist who can come at that time.",
  "Text the one who has waited longest. If they haven't answered after two hours, their turn is over. Text the next one.",
  "Don't send any texts between 9 pm and 8 am.",
  "The first person to say yes during their turn gets the appointment.",
];
/** Half hours from 8 pm to 8:30 am. */
export const LAST = 25;
const START = 20 * 60, TURN = 120, QUIET = 21 * 60, MORNING = 32 * 60;
export const CANCELED = 0;
export const timeOf = (half: number) => {
  const min = (START + half * 30) % (24 * 60), h = Math.floor(min / 60);
  return `${h % 12 || 12}:${String(min % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};
/** When a text goes out if it's due at `min`, moved out of the quiet hours. */
const allowed = (min: number) => (min > QUIET && min < MORNING ? MORNING : min);
/** When the second person gets their text, in half hours. */
export const SECOND = (allowed(START + TURN) - START) / 30;
export const TURN_OVER = TURN / 30;
