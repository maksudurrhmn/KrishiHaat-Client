import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export interface SectionHeadingProps {
  title: ReactNode;
  description?: ReactNode;
  eyebrow?: string;
  align?: "left" | "center";
  as?: "h1" | "h2" | "h3";
  className?: string;
}

export function SectionHeading({
  title,
  description,
  eyebrow,
  align = "left",
  as: Heading = "h2",
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" && "mx-auto text-center",
        className,
      )}
    >
      {eyebrow ? (
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
          {eyebrow}
        </p>
      ) : null}
      <Heading
        className={cn(
          "text-2xl font-semibold tracking-tight text-text-main sm:text-3xl",
          eyebrow && "mt-2",
        )}
      >
        {title}
      </Heading>
      {description ? (
        <p className="mt-3 text-base leading-7 text-text-muted">{description}</p>
      ) : null}
    </div>
  );
}
