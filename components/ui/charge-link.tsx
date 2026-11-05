"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { charge, goToHash, isModifiedClick } from "@/lib/charge";

/**
 * A link that charges before it navigates (DESIGN.md §6.2). Use it for the one primary action
 * in a panel; give it a `btn` class (buttonClass) so the charge layer exists. Without JS it is a
 * plain link.
 */
export function ChargeLink({ href, onClick, ...props }: ComponentProps<typeof Link> & { href: string }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      {...props}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || isModifiedClick(e)) return;
        e.preventDefault();
        charge(e.currentTarget, () => (href.startsWith("#") ? goToHash(href) : router.push(href)));
      }}
    />
  );
}
