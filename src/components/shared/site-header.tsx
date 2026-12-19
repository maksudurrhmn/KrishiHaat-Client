"use client";

import { Button, ButtonLink, Container } from "@/components/ui";
import { cn } from "@/lib/utils";
import { ArrowRight, Menu, Sprout, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "Explore Harvests", href: "#harvests" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "About", href: "#about" },
] as const;

export function SiteHeader() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const closeMenu = () => setIsMenuOpen(false);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMenuOpen]);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border-subtle/80 bg-background/95 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link
          href="#home"
          onClick={closeMenu}
          className="inline-flex shrink-0 items-center gap-2.5 rounded-lg"
          aria-label="KrishiHaat — back to top"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <Sprout className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold tracking-tight text-text-main">
            Krishi<span className="text-accent">Haat</span>
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-text-muted transition-colors hover:bg-surface-hover hover:text-text-main"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ButtonLink
            href="#harvests"
            size="sm"
            rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
            className="hidden sm:inline-flex"
          >
            Explore Harvests
          </ButtonLink>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={
              isMenuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            className="h-10 w-10 p-0 md:hidden"
          >
            {isMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </Button>
        </div>
      </Container>

      <div
        id="mobile-navigation"
        className={cn(
          "border-t border-border-subtle bg-background md:hidden",
          isMenuOpen ? "block" : "hidden",
        )}
      >
        <Container className="py-4">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={closeMenu}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-text-main transition-colors hover:bg-surface-hover"
              >
                {link.label}
              </a>
            ))}
            <ButtonLink
              href="#harvests"
              onClick={closeMenu}
              size="md"
              className="mt-3 w-full"
              rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            >
              Explore Harvests
            </ButtonLink>
          </nav>
        </Container>
      </div>
    </header>
  );
}
