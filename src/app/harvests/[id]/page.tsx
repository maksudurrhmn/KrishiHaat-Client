import { HarvestDetail } from "@/components/features/harvest/harvest-detail";
import { SiteFooter } from "@/components/shared/site-footer";
import { SiteHeader } from "@/components/shared/site-header";
import { Container } from "@/components/ui";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Harvest Details",
};

export default async function HarvestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-background py-10 sm:py-14">
        <Container>
          <HarvestDetail batchId={id} />
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
