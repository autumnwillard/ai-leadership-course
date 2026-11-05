"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookA, FlaskConical, Layers, LayoutDashboard, Map } from "lucide-react";

const NAV = [
  { href: "/", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/map", label: "Map", Icon: Map },
  { href: "/labs", label: "Labs", Icon: FlaskConical },
  { href: "/review", label: "Review", Icon: Layers },
  { href: "/glossary", label: "Glossary", Icon: BookA },
];

export function MainNav(props: { pathname?: string | null; reviewsDue?: number }) {
  return "pathname" in props ? (
    <NavLinks pathname={props.pathname ?? null} />
  ) : (
    <ActiveNav reviewsDue={props.reviewsDue} />
  );
}

function ActiveNav({ reviewsDue }: { reviewsDue?: number }) {
  return <NavLinks pathname={usePathname()} reviewsDue={reviewsDue} />;
}

function NavLinks({ pathname, reviewsDue = 0 }: { pathname: string | null; reviewsDue?: number }) {
  return (
    // The nav fills the header's height so nothing inside it (active bar, focus
    // ring) overflows vertically: overflow-x:auto forces overflow-y to auto too,
    // and any overflow there becomes a vertical scrollbar and clips the ring.
    // px-1 leaves room for the first/last item's focus ring inside the scroller.
    <nav aria-label="Main" className="flex gap-1 self-stretch overflow-x-auto px-1">
      {NAV.map(({ href, label, Icon }) => {
        const active = pathname !== null && (href === "/" ? pathname === "/" : pathname.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`group relative flex items-center whitespace-nowrap text-ui focus-visible:outline-none ${
              active ? "text-foreground" : "text-fg-secondary hover:text-foreground"
            }`}
          >
            {/* The visible pill carries hover and the focus ring (2px, offset 2px). */}
            <span
              className={`flex min-h-9 items-center gap-1.5 rounded-md px-3 group-focus-visible:focus-ring ${
                active ? "" : "group-hover:bg-surface-3"
              }`}
            >
              <Icon aria-hidden className="size-4" />
              <span className="hidden sm:inline">{label}</span>
              <span className="sr-only sm:hidden">{label}</span>
              {href === "/review" && reviewsDue > 0 && (
                <span className="rounded-sm bg-primary px-1.5 font-mono text-caption tabular-nums text-primary-foreground">
                  {reviewsDue}
                  <span className="sr-only"> {reviewsDue === 1 ? "card" : "cards"} due</span>
                </span>
              )}
            </span>
            {active && <span aria-hidden className="absolute inset-x-3 bottom-0 h-0.5 bg-signal" />}
          </Link>
        );
      })}
    </nav>
  );
}
