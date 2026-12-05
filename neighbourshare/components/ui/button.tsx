import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary";

// Disabled buttons get their own colours instead of reduced opacity, which
// would drop the text below WCAG contrast: muted text on the surface colour
// (AAA in both modes) with a dashed border, so they still read as disabled.
const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2 font-medium transition-colors disabled:cursor-not-allowed disabled:border-dashed disabled:border-input-border disabled:bg-surface disabled:text-muted";

const variants: Record<Variant, string> = {
  // Standard button: green with a border in the text colour (black in light
  // mode; light in dark mode, where a black border wouldn't show).
  primary:
    "border border-foreground bg-primary text-on-primary not-disabled:hover:bg-primary-hover",
  secondary:
    "border border-input-border bg-surface text-foreground not-disabled:hover:bg-border",
};

/**
 * Button classes, for links that should look like a button:
 * <Link href="/listings/new" className={buttonClasses()}>Add a listing</Link>
 */
export function buttonClasses(variant: Variant = "primary", className = "") {
  return `${base} ${variants[variant]} ${className}`.trim();
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
};

/** Defaults to type="button"; pass type="submit" inside forms. */
export function Button({
  variant = "primary",
  type = "button",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses(variant, className)}
      {...props}
    />
  );
}
