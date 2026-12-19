import { FarmerCta } from "@/components/features/home/farmer-cta";
import { FeaturedHarvests } from "@/components/features/home/featured-harvests";
import { HeroSection } from "@/components/features/home/hero-section";
import { HowItWorks } from "@/components/features/home/how-it-works";
import { WhyKrishihaat } from "@/components/features/home/why-krishihaat";
import { SiteFooter } from "@/components/shared/site-footer";
import { SiteHeader } from "@/components/shared/site-header";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <HeroSection />
        <FeaturedHarvests />
        <HowItWorks />
        <WhyKrishihaat />
        <FarmerCta />
      </main>
      <SiteFooter />
    </>
  );
}
