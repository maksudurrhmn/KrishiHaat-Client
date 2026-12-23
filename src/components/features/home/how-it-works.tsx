import { Container, SectionHeading } from "@/components/ui";
import { Compass, ShoppingBasket, Truck, type LucideIcon } from "lucide-react";

interface ProcessStep {
  step: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

const STEPS = [
  {
    step: "01",
    title: "Explore Upcoming Harvests",
    description:
      "Browse seasonal harvest batches with clear pricing, farm origin, and expected harvest dates.",
    icon: Compass,
  },
  {
    step: "02",
    title: "Preorder Your Fresh Produce",
    description:
      "Reserve the quantity you need directly from the farm before harvest day arrives.",
    icon: ShoppingBasket,
  },
  {
    step: "03",
    title: "Receive It Fresh From the Farm",
    description:
      "Your produce is harvested for confirmed orders and delivered fresh from farm to home.",
    icon: Truck,
  },
] as const satisfies readonly ProcessStep[];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-24 bg-background py-20 sm:py-24"
    >
      <Container>
        <SectionHeading
          align="center"
          eyebrow="How It Works"
          title="From harvest planning to your doorstep"
          description="Three straightforward steps connect your table to the season's freshest harvests."
        />

        <div className="kh-reveal-grid mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map(({ step, title, description, icon: Icon }) => (
            <article
              key={step}
              className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-xs transition-shadow duration-200 hover:shadow-sm sm:p-7"
            >
              <div className="flex items-center justify-between gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-light text-accent">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-text-muted">
                  Step {step}
                </span>
              </div>
              <h3 className="mt-6 text-lg font-semibold tracking-tight text-text-main">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-text-muted">
                {description}
              </p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
