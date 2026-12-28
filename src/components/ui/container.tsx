import { cn } from "@/lib/utils";
import { forwardRef, type HTMLAttributes } from "react";

export const Container = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8",
          className,
        )}
        {...props}
      />
    );
  },
);

Container.displayName = "Container";
