import { SiteFooter } from "@/components/shared/site-footer";
import { SiteHeader } from "@/components/shared/site-header";
import { ButtonLink, Container } from "@/components/ui";
import { ArrowLeft, Compass, Sprout } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page Not Found",
};

export default function NotFoundPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center bg-background py-16 sm:py-24">
        <Container className="flex justify-center">
          <div className="w-full max-w-xl rounded-2xl border border-border-subtle bg-surface px-6 py-10 text-center shadow-xs sm:px-12 sm:py-14">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-light text-accent">
              <Sprout className="h-7 w-7" aria-hidden="true" />
            </span>
            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-accent">Error 404</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-text-main sm:text-4xl">
              Page not found
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-text-muted sm:text-base sm:leading-7">
              Sorry, we couldn&apos;t find the page you&apos;re looking for. It may have been moved, removed, or the link you followed may be incorrect.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <ButtonLink
                href="/"
                variant="primary"
                size="lg"
                leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
              >
                Back to Home
              </ButtonLink>
              <ButtonLink
                href="/harvests"
                variant="outline"
                size="lg"
                leftIcon={<Compass className="h-4 w-4" aria-hidden="true" />}
              >
                Explore Harvest
              </ButtonLink>
            </div>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
