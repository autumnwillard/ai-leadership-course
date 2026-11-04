import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "lab" | "secondary" | "ghost";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary:
    "chamfer chamfer-sm [--chamfer-fill:var(--primary)] [--chamfer-edge:var(--primary)] text-primary-foreground font-semibold hover:[--chamfer-fill:var(--signal-hover)] dark:hover:shadow-glow-signal",
  lab: "chamfer chamfer-sm [--chamfer-fill:var(--ion)] [--chamfer-edge:var(--ion)] text-ion-foreground font-semibold dark:hover:shadow-glow-ion",
  secondary: "rounded-md border border-input bg-secondary text-secondary-foreground hover:bg-surface-3",
  ghost: "rounded-md text-fg-secondary hover:bg-surface-3 hover:text-foreground",
};

// Disabled never uses opacity (DESIGN §5.12): it swaps to a legible muted fill.
const DISABLED =
  "disabled:cursor-not-allowed disabled:text-fg-muted disabled:[--chamfer-fill:var(--surface-2)] disabled:[--chamfer-edge:var(--border)] disabled:shadow-none";

const SIZES: Record<Size, string> = {
  sm: "min-h-8 px-3 text-ui",
  md: "min-h-10 px-4 text-ui",
  lg: "min-h-12 px-6 text-body",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = "") {
  return `inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors active:translate-y-px ${VARIANTS[variant]} ${SIZES[size]} ${DISABLED} ${extra}`;
}

export function Button({
  variant,
  size,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type="button" className={buttonClass(variant, size, className)} {...props} />;
}
