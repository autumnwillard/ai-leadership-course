import type { Metadata } from "next";

export const metadata: Metadata = { title: "Glossary" };

export default function GlossaryPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-h1">Glossary</h1>
      <p className="mt-2 text-fg-secondary">Coming soon: Glossary with hover popovers (build phase 5).</p>
    </div>
  );
}
