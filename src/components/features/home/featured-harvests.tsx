import { Badge, ButtonLink, Container, SectionHeading } from "@/components/ui";
import { formatCurrency } from "@/lib/utils";
import type { CropCategory } from "@/types";
import { ArrowDown, CalendarDays, MapPin } from "lucide-react";
import Image from "next/image";

interface SampleHarvest {
  id: string;
  name: string;
  category: CropCategory;
  pricePerKg: number;
  district: string;
  harvestDate: string;
  imageUrl: string;
  imageAlt: string;
}

const SAMPLE_HARVESTS = [
  {
    id: "tomatoes",
    name: "Fresh Organic Tomatoes",
    category: "Vegetable",
    pricePerKg: 45,
    district: "Jashore",
    harvestDate: "Jan 12, 2027",
    imageUrl: "/images/harvest-tomatoes.jpg",
    imageAlt: "Fresh ripe organic tomatoes on the vine",
  },
  {
    id: "potatoes",
    name: "Premium Local Potatoes",
    category: "Vegetable",
    pricePerKg: 28,
    district: "Munshiganj",
    harvestDate: "Jan 20, 2027",
    imageUrl: "/images/harvest-potatoes.jpg",
    imageAlt: "Freshly harvested local potatoes with natural soil",
  },
  {
    id: "mangoes",
    name: "Seasonal Mangoes",
    category: "Fruit",
    pricePerKg: 110,
    district: "Rajshahi",
    harvestDate: "May 25, 2027",
    imageUrl: "/images/harvest-mangoes.jpg",
    imageAlt: "Ripe seasonal red and yellow mangoes",
  },
  {
    id: "spinach",
    name: "Fresh Green Spinach",
    category: "Vegetable",
    pricePerKg: 35,
    district: "Cumilla",
    harvestDate: "Jan 8, 2027",
    imageUrl: "/images/harvest-spinach.jpg",
    imageAlt: "Fresh green spinach leaves tied in a bunch",
  },
] as const satisfies readonly SampleHarvest[];

export function FeaturedHarvests() {
  return (
    <section
      id="harvests"
      className="scroll-mt-24 border-y border-border-subtle bg-surface py-20 sm:py-24"
    >
      <Container>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            eyebrow="Seasonal preview"
            title="Featured Harvests"
            description="Four sample listings showing how upcoming harvests will appear on KrishiHaat — with transparent pricing, origin, and harvest timing."
          />
          <ButtonLink
            href="#harvests"
            variant="outline"
            size="sm"
            rightIcon={<ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />}
            className="w-fit shrink-0"
          >
            Explore Harvests
          </ButtonLink>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {SAMPLE_HARVESTS.map((harvest) => (
            <article
              key={harvest.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-xs transition-shadow duration-200 hover:shadow-md"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-surface-hover">
                <Image
                  src={harvest.imageUrl}
                  alt={harvest.imageAlt}
                  fill
                  sizes="(min-width: 1024px) 300px, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
                <Badge
                  variant="outline"
                  className="absolute left-3 top-3 bg-surface shadow-xs"
                >
                  Sample listing
                </Badge>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                      {harvest.category}
                    </p>
                    <h3 className="mt-1.5 text-lg font-semibold leading-snug tracking-tight text-text-main">
                      {harvest.name}
                    </h3>
                  </div>
                  <p className="shrink-0 text-right text-base font-semibold text-primary">
                    {formatCurrency(harvest.pricePerKg)}
                    <span className="block text-xs font-normal text-text-muted">
                      per kg
                    </span>
                  </p>
                </div>

                <dl className="mt-4 space-y-2 border-t border-border-subtle pt-4 text-sm text-text-muted">
                  <div className="flex items-center gap-2">
                    <MapPin
                      className="h-4 w-4 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                    <dt className="sr-only">District</dt>
                    <dd>{harvest.district} District</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <CalendarDays
                      className="h-4 w-4 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                    <dt className="sr-only">Expected harvest date</dt>
                    <dd>Harvest: {harvest.harvestDate}</dd>
                  </div>
                </dl>
              </div>
            </article>
          ))}
        </div>

        <p className="mt-6 text-sm text-text-muted">
          Sample listings are illustrative previews only and are not live
          availability.
        </p>
      </Container>
    </section>
  );
}
