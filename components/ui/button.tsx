import type { ButtonHTMLAttributes } from "react";

/**
 * HUD buttons (DESIGN.md §4.1): 1px line, uppercase Jura, square corners. Use `buttonClass`
 * on a <Link> for navigation and <Button> for actions.
 * - primary: solid cyan, the one main action in a view
 * - secondary: cyan outline
 * - ghost: --edge outline, quiet actions (Back, Retake)
 * - quiet: no border, for inline/tertiary actions
 * - lab: azure outline, agent-lab actions
 * Add `is-charging` for the charge fill before an action fires (components/ui/charge.ts).
 */
type Variant = "primary" | "secondary" | "ghost" | "quiet" | "lab";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary: "btn-solid",
  secondary: "",
  ghost: "btn-ghost",
  quiet: "btn-quiet",
  lab: "btn-lab",
};

const SIZES: Record<Size, string> = { sm: "btn-sm", md: "btn-md", lg: "btn-lg" };

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = "") {
  return `btn ${VARIANTS[variant]} ${SIZES[size]} ${extra}`.trim();
}

export function Button({
  variant,
  size,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type="button" className={buttonClass(variant, size, className)} {...props} />;
}
