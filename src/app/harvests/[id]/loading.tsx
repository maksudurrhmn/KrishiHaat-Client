import { HarvestDetailSkeleton } from "@/components/features/harvest/harvest-detail-skeleton";
import { SiteFooter } from "@/components/shared/site-footer";
import { SiteHeader } from "@/components/shared/site-header";
import { Container } from "@/components/ui";

export default function Loading() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-background py-10 sm:py-14">
        <Container>
          <HarvestDetailSkeleton />
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
