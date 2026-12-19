import { Container } from "@/components/ui";
import { Sprout } from "lucide-react";

const FOOTER_LINKS = [
  { label: "Home", href: "#home" },
  { label: "Explore Harvests", href: "#harvests" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "About", href: "#about" },
] as const;

export function SiteFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-primary text-primary-foreground">
      <Container className="py-12 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_0.7fr_1.1fr]">
          <div className="max-w-sm">
            <a
              href="#home"
              className="inline-flex items-center gap-2.5 rounded-lg"
              aria-label="KrishiHaat — back to top"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-foreground/10 text-primary-foreground">
                <Sprout className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-lg font-semibold tracking-tight">
                KrishiHaat
              </span>
            </a>
            <p className="mt-4 text-sm leading-6 text-primary-foreground/75">
              A farm-to-home harvest pre-order platform connecting local farming
              communities with buyers who value fresh, traceable food.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-primary-foreground">
              Explore
            </h2>
            <nav aria-label="Footer" className="mt-4 flex flex-col gap-2.5">
              {FOOTER_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="w-fit text-sm text-primary-foreground/75 transition-colors hover:text-primary-foreground"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-primary-foreground">
              Growing together
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <div>
                <h3 className="text-sm font-medium text-primary-foreground">
                  For buyers
                </h3>
                <p className="mt-1 text-sm leading-6 text-primary-foreground/75">
                  Preorder seasonal harvests directly from verified local farms.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-primary-foreground">
                  For farming communities
                </h3>
                <p className="mt-1 text-sm leading-6 text-primary-foreground/75">
                  Bring your harvest closer to buyers. Farmer onboarding is
                  coming soon —{" "}
                  <a
                    href="#farmers"
                    className="underline underline-offset-4 transition-colors hover:text-primary-foreground"
                  >
                    learn more
                  </a>
                  .
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-primary-foreground/15 pt-6 text-xs text-primary-foreground/65 sm:flex-row sm:items-center sm:justify-between">
          <p>© {currentYear} KrishiHaat. All rights reserved.</p>
          <p>Farm-to-home harvest pre-orders for Bangladesh.</p>
        </div>
      </Container>
    </footer>
  );
}
