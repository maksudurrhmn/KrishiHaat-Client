import { cn } from "@/lib/utils";
import { forwardRef, type HTMLAttributes } from "react";

export type BadgeVariant =
  | "primary"
  | "accent"
  | "neutral"
  | "outline"
  | "destructive";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantStyles: Record<BadgeVariant, string> = {
  primary: "bg-primary text-primary-foreground",
  accent: "bg-accent-light text-accent",
  neutral: "bg-surface-hover text-text-muted",
  outline: "border-border-subtle bg-surface text-text-main",
  destructive: "bg-destructive text-destructive-foreground",
};

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = "accent", ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(
          "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-transparent px-2.5 py-0.5 text-xs font-medium leading-5",
          variantStyles[variant],
          className,
        )}
        {...props}
      />
    );
  },
);

Badge.displayName = "Badge";
