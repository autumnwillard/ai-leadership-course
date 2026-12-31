/** "Lend it out for a week first" (J3.3). Choose a product, run a quick version for a week, and choose again. */
export type NeedId = "pay" | "remind" | "map" | "scores" | "days" | "other" | "parts" | "photo";
export const FEATURES: Record<NeedId, string> = {
  pay: "Online payment",
  remind: "Reminders by text",
  map: "Map of the shelves",
  scores: "Member ratings",
  days: "Loans of any length",
  other: "Booking for somebody else",
  parts: "Checklist of loose parts",
  photo: "Photo of every tool",
};
export type ProductId = "grand" | "neat" | "plain";
export const PRODUCTS: { id: ProductId; name: string; price: number; has: NeedId[] }[] = [
  { id: "grand", name: "ToolCloud", price: 90, has: ["pay", "remind", "map", "scores", "photo", "days"] },
  { id: "neat", name: "Lendly", price: 60, has: ["pay", "remind", "photo", "map"] },
  { id: "plain", name: "Shed Book", price: 35, has: ["days", "other", "parts", "remind"] },
];
export const productOf = (id: ProductId) => PRODUCTS.find((p) => p.id === id)!;
/** What the week with the quick version showed. A day either needs something, or shows that you don't. */
export const WEEK: { day: string; text: string; needs?: NeedId }[] = [
  { day: "Monday", text: "A member wants the tile cutter until the bathroom is finished. The quick version only lends for a day.", needs: "days" },
  { day: "Tuesday", text: "Three people who don't have a smartphone come in. You book for them, under your own name.", needs: "other" },
  { day: "Wednesday", text: "You had put in a page for online payment. Everybody has paid for the year, so nobody opens it." },
  { day: "Thursday", text: "The drill comes back without its charger. Nobody can say who had it last.", needs: "parts" },
  { day: "Friday", text: "Another drill comes back without its bits. You start writing lists on tape.", needs: "parts" },
  { day: "Saturday", text: "Forty people come in. They all ask you where things are, and nobody looks at the map." },
];
export const NEEDED = [...new Set(WEEK.flatMap((d) => d.needs ?? []))];
export const covers = (id: ProductId) => NEEDED.filter((n) => productOf(id).has.includes(n)).length;
