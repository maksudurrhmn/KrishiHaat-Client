import { Badge, ButtonLink, Container } from "@/components/ui";
import {
  ArrowDown,
  ArrowRight,
  Leaf,
  ShieldCheck,
  Sprout,
} from "lucide-react";
import Image from "next/image";

export function HeroSection() {
  return (
    <section
      id="home"
      className="relative scroll-mt-24 overflow-hidden bg-background"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 top-16 h-96 w-96 rounded-full bg-accent-light opacity-70 blur-3xl"
      />

      <Container className="relative grid items-center gap-14 py-14 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-24">
        <div className="max-w-2xl">
          <Badge variant="accent" className="kh-enter gap-1.5 px-3 py-1 text-xs">
            <Sprout className="h-3.5 w-3.5" aria-hidden="true" />
            Farm-to-home harvest pre-orders
          </Badge>

          <h1 className="kh-enter kh-enter-2 mt-6 text-balance text-4xl font-semibold leading-[1.08] tracking-tight text-text-main sm:text-5xl lg:text-6xl">
            Fresh From the Farm,{" "}
            <span className="text-primary">Straight to Your Home.</span>
          </h1>

          <p className="kh-enter kh-enter-3 mt-6 max-w-xl text-base leading-7 text-text-muted sm:text-lg sm:leading-8">
            Preorder upcoming harvests directly from verified farming
            communities. KrishiHaat connects you with local growers — so every
            meal starts with fresh, traceable produce and fair support for the
            people who grow it.
          </p>

          <div className="kh-enter kh-enter-4 mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <ButtonLink
              href="/harvests"
              size="lg"
              rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              className="w-full sm:w-auto"
            >
              Explore Harvest
            </ButtonLink>
            <ButtonLink
              href="#how-it-works"
              variant="outline"
              size="lg"
              rightIcon={<ArrowDown className="h-4 w-4" aria-hidden="true" />}
              className="w-full sm:w-auto"
            >
              How It Works
            </ButtonLink>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-text-muted">
            <span className="inline-flex items-center gap-2 font-medium text-text-main">
              <ShieldCheck
                className="h-4 w-4 text-accent"
                aria-hidden="true"
              />
              Verified farming communities
            </span>
            <span
              aria-hidden="true"
              className="hidden h-4 w-px bg-border-subtle sm:block"
            />
            <span className="inline-flex items-center gap-2">
              <Leaf className="h-4 w-4 text-accent" aria-hidden="true" />
              Direct from local farms
            </span>
          </div>
        </div>

        <div className="kh-enter kh-enter-2 relative mx-auto w-full max-w-md lg:mr-0 lg:ml-auto">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-border-subtle bg-surface shadow-xl">
            <Image
              src="/images/hero-farmer.jpg"
              alt="A farmer planting rice seedlings in a lush green paddy field in Bangladesh"
              fill
              preload
              sizes="(min-width: 1024px) 36rem, (min-width: 640px) 70vw, 100vw"
              className="object-cover"
            />
          </div>

          <div className="kh-enter kh-enter-4 absolute bottom-4 left-4 right-4 rounded-2xl border border-border-subtle bg-surface/95 p-4 shadow-lg backdrop-blur-sm sm:bottom-6 sm:left-6 sm:right-auto sm:w-64">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-light text-accent">
                <Leaf className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-text-main">
                  Harvested to order
                </p>
                <p className="mt-0.5 text-xs leading-5 text-text-muted">
                  Fresher produce and less waste from farm to home.
                </p>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
