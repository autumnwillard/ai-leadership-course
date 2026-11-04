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

export function MainNav(props: { pathname?: string | null }) {
  return "pathname" in props ? <NavLinks pathname={props.pathname ?? null} /> : <ActiveNav />;
}

function ActiveNav() {
  return <NavLinks pathname={usePathname()} />;
}

function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Main" className="flex gap-1 overflow-x-auto">
      {NAV.map(({ href, label, Icon }) => {
        const active = pathname !== null && (href === "/" ? pathname === "/" : pathname.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`relative flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-ui ${
              active ? "text-foreground" : "text-fg-secondary hover:bg-surface-3 hover:text-foreground"
            }`}
          >
            <Icon aria-hidden className="size-4" />
            <span className="hidden sm:inline">{label}</span>
            <span className="sr-only sm:hidden">{label}</span>
            {active && <span aria-hidden className="absolute inset-x-3 -bottom-[11px] h-0.5 bg-signal" />}
          </Link>
        );
      })}
    </nav>
  );
}
