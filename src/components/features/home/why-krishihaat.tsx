import { Container, SectionHeading } from "@/components/ui";
import {
  ClipboardList,
  Handshake,
  Leaf,
  ShieldCheck,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

interface Benefit {
  title: string;
  description: string;
  icon: LucideIcon;
}

const BENEFITS = [
  {
    title: "Direct Farm-to-Home Connection",
    description:
      "Buy straight from the source. Every preorder links your household to the farm that grows your food.",
    icon: Handshake,
  },
  {
    title: "Verified Farming Communities",
    description:
      "Farming communities are verified so buyers can preorder with confidence from growers they can trust.",
    icon: ShieldCheck,
  },
  {
    title: "Transparent Harvest Information",
    description:
      "See harvest timing, quantity, pricing, and district origin clearly before you reserve.",
    icon: ClipboardList,
  },
  {
    title: "Better Opportunities for Local Farmers",
    description:
      "Plan harvests around real demand, reduce waste, and reach buyers who value fresh, local food.",
    icon: TrendingUp,
  },
] as const satisfies readonly Benefit[];

export function WhyKrishihaat() {
  return (
    <section
      id="about"
      aria-label="Why KrishiHaat"
      className="scroll-mt-24 border-y border-border-subtle bg-surface py-20 sm:py-24"
    >
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <SectionHeading
              eyebrow="Why KrishiHaat"
              title="A better way to buy and grow food."
              description="KrishiHaat is designed around trust, freshness, and fair value for both home buyers and the communities that grow our food."
            />

            <div className="mt-8 flex items-start gap-3 rounded-2xl border border-border-subtle bg-background p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-light text-accent">
                <Leaf className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="text-sm leading-6 text-text-muted">
                <span className="font-semibold text-text-main">
                  Preordering changes the math.
                </span>{" "}
                When buyers commit ahead of harvest, farmers can plan better,
                harvest with purpose, and waste less.
              </p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {BENEFITS.map(({ title, description, icon: Icon }) => (
              <article
                key={title}
                className="rounded-2xl border border-border-subtle bg-background p-6"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent-light text-accent">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold tracking-tight text-text-main">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-text-muted">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
