import { Suspense } from "react";
import Link from "next/link";
import { getCourse } from "@/lib/content";
import { getReviewSummary } from "@/lib/review";
import { Crumbs, type CrumbIndex } from "./crumbs";
import { HudToggles } from "./hud-toggles";
import { Icon } from "@/components/ui/icon";

async function crumbIndex(): Promise<CrumbIndex> {
  const course = await getCourse();
  return Object.fromEntries(
    Object.values(course.moduleMap).map((m) => [
      m.id,
      [m.code, m.title, Object.fromEntries(m.lessons.map((l, i) => [l.slug, `${m.code}.${i + 1} ${l.title}`]))],
    ]),
  );
}

async function CrumbsWithIndex() {
  return <Crumbs index={await crumbIndex()} />;
}

/** The reviews-due count, linking to the queue. Reads the DB, so it streams in. Hidden at zero. */
async function ReviewsDue() {
  const { due } = await getReviewSummary();
  if (!due) return null;
  return (
    <Link href="/review" className="chip chip-due due-link">
      <Icon name="due" />
      <span className="sr-only">Review: </span>
      <span className="num">{due}</span>
      <span className="due-word"> due</span>
    </Link>
  );
}

/** The HUD top bar (DESIGN.md §5.1): brand, rail, breadcrumbs, Back/Esc, reviews due, toggles, Settings. */
export function SiteHeader() {
  return (
    <header className="topbar">
      <div className="topbar-in">
        <Link href="/" className="brand" aria-label="Starboard home">
          STARBOARD
        </Link>
        <svg className="topbar-rail" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 400 14">
          <path d="M0 7H150L158 1H242L250 7H400" fill="none" stroke="var(--line)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <path d="M158 1H242" stroke="var(--cyan)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </svg>
        <Suspense fallback={null}>
          <CrumbsWithIndex />
        </Suspense>
        <div className="topbar-r">
          <Suspense fallback={null}>
            <ReviewsDue />
          </Suspense>
          <HudToggles />
          <Link href="/settings" aria-label="Settings" className="topbar-icon">
            <Icon name="settings" className="size-[18px]" />
          </Link>
        </div>
      </div>
    </header>
  );
}
