import Link from "next/link";
import { forwardRef, type AnchorHTMLAttributes, type ReactNode } from "react";
import {
  buttonVariants,
  type ButtonSize,
  type ButtonVariant,
} from "./button";

export interface ButtonLinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const ButtonLink = forwardRef<HTMLAnchorElement, ButtonLinkProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      leftIcon,
      rightIcon,
      children,
      href,
      ...props
    },
    ref,
  ) => {
    return (
      <Link
        ref={ref}
        href={href}
        className={buttonVariants({ variant, size, className })}
        {...props}
      >
        {leftIcon}
        {children}
        {rightIcon}
      </Link>
    );
  },
);

ButtonLink.displayName = "ButtonLink";
