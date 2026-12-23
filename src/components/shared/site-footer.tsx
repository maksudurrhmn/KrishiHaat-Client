import { Container } from "@/components/ui";
import { Sprout } from "lucide-react";
import Link from "next/link";

const FOOTER_LINKS = [
  { label: "Home", href: "/#home" },
  { label: "Explore Harvest", href: "/harvests" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "About", href: "/#about" },
] as const;

export function SiteFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-primary text-primary-foreground">
      <Container className="py-12 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_0.7fr_1.1fr]">
          <div className="max-w-sm">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 rounded-lg"
              aria-label="KrishiHaat — home"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-foreground/10 text-primary-foreground">
                <Sprout className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-lg font-semibold tracking-tight">
                KrishiHaat
              </span>
            </Link>
            <p className="mt-4 text-sm leading-6 text-primary-foreground/75">
              A farm-to-home harvest preorder platform connecting communities
              with fresh, trusted local produce.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-primary-foreground">
              Explore
            </h2>
            <nav aria-label="Footer" className="mt-4 flex flex-col gap-2.5">
              {FOOTER_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="w-fit text-sm text-primary-foreground/75 transition-colors hover:text-primary-foreground"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-primary-foreground">
              Our promise
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-6 text-primary-foreground/75">
              KrishiHaat connects local farming communities with buyers who
              value freshness, planning ahead, and knowing where their food
              comes from.
            </p>
          </div>
        </div>

        <div className="mt-10 border-t border-primary-foreground/15 pt-6 text-sm text-primary-foreground/60">
          <p>© {currentYear} KrishiHaat. All rights reserved.</p>
        </div>
      </Container>
    </footer>
  );
}
