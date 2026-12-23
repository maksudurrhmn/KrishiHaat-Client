import { AIAssistantChat } from "@/components/features/ai/ai-assistant-chat";
import { SiteFooter } from "@/components/shared/site-footer";
import { SiteHeader } from "@/components/shared/site-header";
import { Container, SectionHeading } from "@/components/ui";
import { Leaf, MapPin, Sprout } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Harvest Assistant",
  description: "Ask farming and KrishiHaat questions. Get general crop and season guidance for Bangladesh.",
};

const CAPABILITIES = [
  { icon: Sprout, title: "Crop & season guidance", text: "General crop suggestions by district and season in Bangladesh." },
  { icon: Leaf, title: "Cultivation basics", text: "Basic harvest and cultivation practice explanations in simple language." },
  { icon: MapPin, title: "KrishiHaat help", text: "How KrishiHaat's farm-to-home harvest pre-order platform works." },
] as const;

export default function AIAssistantPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-background py-10 sm:py-14">
        <Container>
          <SectionHeading
            eyebrow="AI Harvest Assistant"
            title="Farming guidance, made simple"
            description="Ask general agriculture questions or learn how KrishiHaat works. Answers are AI-generated guidance for Bangladesh's context — not live prices, availability, or expert diagnosis."
          />

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {CAPABILITIES.map((c) => (
              <div key={c.title} className="rounded-2xl border border-border-subtle bg-surface p-5">
                <c.icon className="h-5 w-5 text-accent" aria-hidden="true" />
                <h2 className="mt-3 text-sm font-semibold text-text-main">{c.title}</h2>
                <p className="mt-1 text-sm leading-6 text-text-muted">{c.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <AIAssistantChat />
          </div>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
