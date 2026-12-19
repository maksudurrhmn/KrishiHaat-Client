import { Badge, Container, SectionHeading } from "@/components/ui";
import { Leaf, PackageCheck, Sprout } from "lucide-react";

const highlights = [
  {
    title: "Pre-order harvest batches",
    description:
      "Reserve seasonal produce ahead of harvest day so farmers know exactly what to grow and deliver.",
    icon: Sprout,
  },
  {
    title: "Direct from local farms",
    description:
      "Connect straight with local growers and know where your food comes from.",
    icon: Leaf,
  },
  {
    title: "Planned, fresher deliveries",
    description:
      "Harvested for confirmed orders and routed from farm to home with less waste.",
    icon: PackageCheck,
  },
] as const;

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col">
      <section className="relative overflow-hidden border-b border-border-subtle bg-background">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-accent-light opacity-70 blur-3xl"
        />
        <Container className="relative py-20 sm:py-28 lg:py-32">
          <div className="max-w-3xl">
            <Badge variant="accent">Farm-to-home harvest pre-orders</Badge>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.1] tracking-tight text-text-main sm:text-5xl lg:text-6xl">
              Fresh harvests, reserved directly from the farm.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-text-muted">
              KrishiHaat is a harvest pre-order platform connecting local farmers
              with home buyers. Plan ahead for seasonal produce, support growers
              directly, and bring fresher food to your table.
            </p>
            <p className="mt-8 text-sm font-medium text-accent">
              Marketplace experiences are coming soon.
            </p>
          </div>
        </Container>
      </section>

      <section className="bg-surface py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="Built for the harvest cycle"
            title="A shorter path from farm to home"
            description="KrishiHaat brings buyers and farmers together around real harvest schedules."
          />
          <div className="mt-12 grid gap-6 sm:grid-cols-3">
            {highlights.map(({ title, description, icon: Icon }) => (
              <article
                key={title}
                className="rounded-xl border border-border-subtle bg-background p-6 shadow-2xs"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-accent-light text-accent">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-text-main">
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
    </main>
  );
}
