import type { Metadata } from "next";
import { PricingView } from "@/components/PricingView";
import { Container, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Pricing" };

export default function PricingPage() {
  return (
    <Container>
      <PageHeader eyebrow="Pricing plans" title="Clear prices, no surprises.">
        Pay per shipment. Choose the speed you need and see every charge up front.
      </PageHeader>
      <PricingView />
    </Container>
  );
}
