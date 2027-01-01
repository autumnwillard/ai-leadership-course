"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { sfx } from "@/lib/sound";

/** Module id → [code, title, { lesson slug: "U1.5 Title" }]: just enough to name any route. */
export type CrumbIndex = Record<string, [code: string, title: string, lessons: Record<string, string>]>;
type Crumb = { label: string; href: string };

const SECTIONS: Record<string, string> = {
  map: "Missions",
  labs: "Labs",
  review: "Review",
  answers: "Your answers",
  glossary: "Codex",
  settings: "Settings",
  progress: "Progress",
};

export function crumbsFor(pathname: string, index: CrumbIndex): Crumb[] {
  const out: Crumb[] = [{ label: "Starboard", href: "/" }];
  const [first, mod, leaf] = pathname.split("/").filter(Boolean);
  if (!first) return out;
  if (first !== "m") {
    out.push({ label: SECTIONS[first] ?? first, href: `/${first}` });
    return out;
  }
  out.push({ label: "Missions", href: "/map" });
  const m = mod ? index[mod] : undefined;
  if (!m) return out;
  out.push({ label: `${m[0]} ${m[1]}`, href: `/m/${mod}` });
  if (leaf) out.push({ label: leaf === "quiz" ? "Quiz" : (m[2][leaf] ?? leaf), href: `/m/${mod}/${leaf}` });
  return out;
}

/** An Esc press belongs to whatever is open or being typed in before it means "back". */
function escIsFree(e: KeyboardEvent) {
  if (e.key !== "Escape" || e.defaultPrevented || e.isComposing) return false;
  const t = e.target as HTMLElement | null;
  if (t?.closest("input, textarea, select, [contenteditable=''], [contenteditable='true'], dialog, [popover]")) return false;
  if (document.querySelector(":popover-open, dialog[open], html.boot-pending")) return false;
  return true;
}

/** Breadcrumbs plus Back (one level up the crumb trail, also on Esc). Crumbs truncate with an ellipsis (full text in `title`). */
export function Crumbs({ index }: { index: CrumbIndex }) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const trail = crumbsFor(pathname, index);
  const parent = trail.length > 1 ? trail[trail.length - 2] : null;

  useEffect(() => {
    if (!parent) return;
    const onKey = (e: KeyboardEvent) => {
      if (!escIsFree(e)) return;
      e.preventDefault();
      sfx.navigate(true);
      router.push(parent.href);
    };
    // window, not document: listeners on document (popovers) get the event first.
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [parent, router]);

  return (
    <div className="topbar-nav">
      <nav className="crumbs" aria-label="Breadcrumb">
        <ol>
          {trail.map((c, i) => (
            <li key={c.href} title={c.label}>
              {i === trail.length - 1 ? (
                <span aria-current="page">{c.label}</span>
              ) : (
                <Link href={c.href}>{c.label}</Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
      {parent && (
        <Link
          href={parent.href}
          className="btn btn-ghost btn-sm"
          aria-keyshortcuts="Escape"
          onClick={() => sfx.navigate(true)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M13 8H4M7.5 4l-4 4 4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
          </svg>
          <span className="back-word">
            Back<span className="sr-only"> to {parent.label}</span>
          </span>
          <kbd className="back-kbd" aria-hidden="true">
            Esc
          </kbd>
        </Link>
      )}
    </div>
  );
}
