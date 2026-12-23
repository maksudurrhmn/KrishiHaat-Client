import { HarvestBrowser } from "@/components/features/harvest/harvest-browser";
import { SiteFooter } from "@/components/shared/site-footer";
import { SiteHeader } from "@/components/shared/site-header";
import { Container, SectionHeading } from "@/components/ui";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Harvest Marketplace",
  description: "Browse open harvest batches from verified farming communities and pre-order fresh produce.",
};

export default function HarvestMarketplacePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-background py-12 sm:py-16">
        <Container>
          <SectionHeading
            eyebrow="Marketplace"
            title="Explore Harvests"
            description="Browse upcoming harvest batches directly from verified farm operators. View details, then pre-order as a buyer."
          />
          <div className="mt-10">
            <HarvestBrowser />
          </div>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
