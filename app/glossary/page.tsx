import type { Metadata } from "next";
import { CATEGORIES, getGlossary, toBrowserData } from "@/lib/glossary";
import { GlossaryBrowser } from "@/components/glossary/glossary-browser";
import "@/components/glossary/glossary.css";

export const metadata: Metadata = { title: "Codex" };

export default async function GlossaryPage() {
  const { entries, verified } = await getGlossary();
  return (
    <div className="cdx">
      <GlossaryBrowser
        {...toBrowserData(entries)}
        categories={CATEGORIES}
        intro={
          <>
            Every term in plain English, with why it matters when you lead AI work. Product features were checked
            against official docs on {verified}.
          </>
        }
      />
    </div>
  );
}
