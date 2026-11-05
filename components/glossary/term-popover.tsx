"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type FocusEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, BookA } from "lucide-react";

const OPEN_DELAY = 300;
const CLOSE_DELAY = 150;

/** Only one term popover is open at a time. */
let closeCurrent: (() => void) | null = null;

/**
 * Inline glossary popover on the native Popover API (popover="manual") with CSS
 * anchor positioning. Meets WCAG 1.4.13: Esc dismisses it wherever focus is,
 * the pointer can move into it (close is delayed), and it stays open until
 * dismissed, unhovered or blurred. Click, Enter and Space pin it open and, from
 * the keyboard, move focus inside; Esc then returns focus to the term.
 */
export function TermPopover({
  id,
  term,
  short,
  related,
  children,
}: {
  id: string;
  term: string;
  short: string;
  related: { id: string; term: string }[];
  children: ReactNode;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const popId = `term-${uid}`;
  const trigger = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const pinned = useRef(false);
  const [open, setOpen] = useState(false);

  function clearTimer() {
    window.clearTimeout(timer.current);
    timer.current = undefined;
  }

  function hide(returnFocus = false) {
    clearTimer();
    pinned.current = false;
    const el = pop.current;
    if (el?.matches(":popover-open")) el.hidePopover();
    setOpen(false);
    if (closeCurrent === hideRef.current) closeCurrent = null;
    if (returnFocus) trigger.current?.focus();
  }
  // Stable identity for the "one open at a time" registry.
  const hideRef = useRef(hide);
  useEffect(() => {
    hideRef.current = hide;
  });

  function show(pin: boolean, focusInside: boolean) {
    clearTimer();
    const el = pop.current;
    if (!el) return;
    if (closeCurrent && closeCurrent !== hideRef.current) closeCurrent();
    pinned.current = pin;
    if (!el.matches(":popover-open")) el.showPopover();
    closeCurrent = () => hideRef.current();
    setOpen(true);
    if (focusInside) el.focus();
  }

  function onClick(e: MouseEvent) {
    const fromKeyboard = e.detail === 0;
    if (open && pinned.current) hide(false);
    else show(true, fromKeyboard);
  }

  function onPointerEnter(e: PointerEvent) {
    if (e.pointerType !== "mouse") return;
    clearTimer();
    if (!open) timer.current = window.setTimeout(() => show(false, false), OPEN_DELAY);
  }

  function onPointerLeave(e: PointerEvent) {
    if (e.pointerType !== "mouse") return;
    clearTimer();
    if (!open || pinned.current) return;
    timer.current = window.setTimeout(() => hide(false), CLOSE_DELAY);
  }

  // While open: Esc dismisses from anywhere, and a press outside closes it.
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      const inside = pop.current?.contains(document.activeElement) ?? false;
      e.preventDefault();
      hideRef.current(inside);
    }
    function onPointerDown(e: globalThis.PointerEvent) {
      const t = e.target as Node;
      if (pop.current?.contains(t) || trigger.current?.contains(t)) return;
      hideRef.current(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  useEffect(() => () => {
    window.clearTimeout(timer.current);
    if (closeCurrent === hideRef.current) closeCurrent = null;
  }, []);

  function onPopBlur(e: FocusEvent) {
    const next = e.relatedTarget as Node | null;
    if (!next || pop.current?.contains(next) || trigger.current?.contains(next)) return;
    hide(false);
  }

  return (
    <span className="term" style={{ "--term-anchor": `--${popId}` } as CSSProperties}>
      <button
        ref={trigger}
        type="button"
        className="term-trigger term-underline"
        aria-expanded={open}
        aria-controls={popId}
        aria-haspopup="dialog"
        data-state={open ? "open" : "closed"}
        data-term={id}
        onClick={onClick}
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
      >
        {children}
      </button>
      <span
        ref={pop}
        id={popId}
        popover="manual"
        role="dialog"
        aria-labelledby={`${popId}-title`}
        tabIndex={-1}
        className="term-popover not-prose"
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        onBlur={onPopBlur}
      >
        <span aria-hidden className="block text-hud text-fg-secondary">
          Glossary
        </span>
        <span id={`${popId}-title`} className="mt-1 block text-h4 font-bold text-foreground">
          {term}
        </span>
        <span className="mt-2 block text-body text-foreground">{short}</span>
        {related.length > 0 && (
          <span className="mt-3 block text-ui text-fg-secondary">
            Related:{" "}
            {related.map((r, i) => (
              <span key={r.id}>
                {i > 0 && ", "}
                <Link href={`/glossary#${r.id}`} className="text-signal underline underline-offset-2 hover:decoration-2">
                  {r.term}
                </Link>
              </span>
            ))}
          </span>
        )}
        <Link
          href={`/glossary#${id}`}
          className="mt-3 inline-flex min-h-6 items-center gap-1.5 text-ui font-semibold text-signal hover:underline"
        >
          <BookA aria-hidden className="size-4" /> Open in glossary<span className="sr-only">: {term}</span>
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </span>
    </span>
  );
}
