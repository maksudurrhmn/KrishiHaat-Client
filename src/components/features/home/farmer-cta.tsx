import { Badge, ButtonLink, Container } from "@/components/ui";
import { ArrowRight, Sprout } from "lucide-react";
import Image from "next/image";

export function FarmerCta() {
  return (
    <section id="farmers" className="scroll-mt-24 bg-background py-16 sm:py-20">
      <Container>
        <div className="kh-reveal-grid grid overflow-hidden rounded-3xl bg-primary text-primary-foreground shadow-lg lg:grid-cols-[1.05fr_0.95fr]">
          <div className="flex flex-col justify-center p-8 sm:p-10 lg:p-14">
            <Badge
              variant="accent"
              className="w-fit gap-1.5 px-3 py-1 text-xs"
            >
              <Sprout className="h-3.5 w-3.5" aria-hidden="true" />
              For farming communities
            </Badge>

            <h2 className="mt-5 max-w-lg text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              Grow Your Reach. Bring Your Harvest Closer.
            </h2>

            <p className="mt-4 max-w-xl text-base leading-7 text-primary-foreground/80">
              KrishiHaat is built for local farmers and farming communities.
              Share upcoming harvests, reach buyers who value freshness, and
              plan with confidence.
            </p>

            <div className="mt-8 flex flex-col items-start gap-3">
              <ButtonLink
                href="/register"
                variant="secondary"
                size="lg"
                rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              >
                Start Selling Your Harvest
              </ButtonLink>
              <p className="text-sm text-primary-foreground/75">
                Choose <strong className="font-medium">Farm Operator</strong> when you register.
              </p>
            </div>
          </div>

          <div className="relative min-h-60 w-full sm:min-h-72 lg:min-h-full">
            <Image
              src="/images/farmer-field.jpg"
              alt="A farmer walking through lush green paddy fields in Bangladesh"
              fill
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </Container>
    </section>
  );
}
