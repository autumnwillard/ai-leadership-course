import type { Metadata } from "next";
import { CATEGORIES, getGlossary, toBrowserData } from "@/lib/glossary";
import { GlossaryBrowser } from "@/components/glossary/glossary-browser";

export const metadata: Metadata = { title: "Glossary" };

export default async function GlossaryPage() {
  const { entries, verified } = await getGlossary();
  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-hud text-fg-secondary">Reference</p>
      <h1 className="mt-1 text-h1">Glossary</h1>
      <p className="mt-2 max-w-reading text-fg-secondary">
        {entries.length} terms in plain English, with why each one matters when you lead AI work. Product features
        were checked against official docs on {verified}.
      </p>
      <GlossaryBrowser {...toBrowserData(entries)} categories={CATEGORIES} />
    </div>
  );
}
