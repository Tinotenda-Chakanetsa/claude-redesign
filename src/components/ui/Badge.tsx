import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "accent";

// Warning + accent use Bunchly Yellow on a pale yellow background with dark
// Ink-Slate text — yellow-on-yellow reads as invisible at small sizes.
const tones: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground ring-1 ring-inset ring-border",
  info: "bg-primary-soft text-primary ring-1 ring-inset ring-primary/20",
  success: "bg-success/10 text-success ring-1 ring-inset ring-success/20",
  warning:
    "bg-accent-soft text-accent-foreground ring-1 ring-inset ring-accent/40",
  accent:
    "bg-accent text-accent-foreground ring-1 ring-inset ring-accent/60",
  danger: "bg-danger/10 text-danger ring-1 ring-inset ring-danger/20",
};

/** Small pill badge — "Overdue", "At Risk", "New", "Pending", etc. */
export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
