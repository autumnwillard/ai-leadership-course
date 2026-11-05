import { Suspense } from "react";
import Link from "next/link";
import { Settings } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { MainNav } from "./main-nav";
import { getReviewSummary } from "@/lib/review";

/** The nav with the "cards due" count on Review. Reads the DB, so it streams in. */
async function MainNavWithReviews() {
  const { due } = await getReviewSummary();
  return <MainNav reviewsDue={due} />;
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 h-(--header-h) border-b border-border bg-surface-1">
      <div className="mx-auto flex h-full max-w-6xl items-center gap-6 px-4">
        <Link href="/" className="flex items-center gap-2 font-display text-ui font-semibold uppercase tracking-[0.04em]">
          <svg aria-hidden viewBox="0 0 16 16" className="size-4 text-signal">
            <path d="M8 1 L13 6 L15 8 L8 15 L1 8 Z" fill="currentColor" />
          </svg>
          AI Leadership
        </Link>
        <Suspense fallback={<MainNav pathname={null} />}>
          <MainNavWithReviews />
        </Suspense>
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <Link
            href="/settings"
            aria-label="Settings"
            className="flex size-9 items-center justify-center rounded-md text-fg-secondary hover:bg-surface-3 hover:text-foreground"
          >
            <Settings aria-hidden className="size-[18px]" />
          </Link>
        </div>
      </div>
    </header>
  );
}
