/**
 * HUD icons (DESIGN.md §4.8): authored 16×16 line icons, 1.4–1.8 stroke, square caps, in
 * currentColor. Server-friendly (no client JS). Always decorative: pair with a word.
 */
const PATHS = {
  due: (
    <>
      <path d="M8 2.2 14.6 13.6H1.4Z" fill="none" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M8 6.4v3.4M8 11.6v.2" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  terminal: (
    <>
      <rect x="1.5" y="2.5" width="13" height="11" fill="none" strokeWidth="1.4" />
      <path d="m4 6 2.2 2L4 10M7.8 10.4h4" fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  chat: <path d="M2 3h12v8H7l-3 2.5V11H2Z" fill="none" strokeWidth="1.4" strokeLinejoin="round" />,
  either: <path d="M5 3 2 6l3 3M2 6h12M11 7l3 3-3 3M14 10H2" fill="none" strokeWidth="1.4" strokeLinejoin="round" />,
  go: <path d="M3 8h9M8.5 4l4 4-4 4" fill="none" strokeWidth="1.6" strokeLinecap="square" />,
  back: <path d="M13 8H4M7.5 4l-4 4 4 4" fill="none" strokeWidth="1.6" strokeLinecap="square" />,
  ok: <path d="m3 8.5 3.2 3L13 4.5" fill="none" strokeWidth="1.8" strokeLinecap="square" />,
  flag: <path d="M3.5 14V2.5M3.5 3h8.5l-2 3 2 3H3.5" fill="none" strokeWidth="1.5" strokeLinejoin="round" />,
  skip: <path d="M3 3.5 9 8l-6 4.5ZM12.5 3.5v9" fill="none" strokeWidth="1.5" strokeLinejoin="round" />,
  book: (
    <path
      d="M2 3h4.5A1.5 1.5 0 0 1 8 4.5V13a1.5 1.5 0 0 0-1.5-1.5H2ZM14 3H9.5A1.5 1.5 0 0 0 8 4.5V13a1.5 1.5 0 0 1 1.5-1.5H14Z"
      fill="none"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  ),
  settings: (
    <>
      <circle cx="8" cy="8" r="2.2" fill="none" strokeWidth="1.4" />
      <path
        d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"
        strokeWidth="1.4"
        strokeLinecap="square"
      />
      <circle cx="8" cy="8" r="4.6" fill="none" strokeWidth="1.2" />
    </>
  ),
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" stroke="currentColor" className={`size-4 shrink-0 ${className}`}>
      {PATHS[name]}
    </svg>
  );
}
