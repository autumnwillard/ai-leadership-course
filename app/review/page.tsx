import type { Metadata } from "next";

export const metadata: Metadata = { title: "Review" };

export default function ReviewPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-h1">Review</h1>
      <p className="mt-2 text-fg-secondary">Coming soon: Spaced-repetition review queue (build phase 4).</p>
    </div>
  );
}
