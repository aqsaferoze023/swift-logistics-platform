import type { Metadata } from "next";
import { Suspense } from "react";
import { SupportView } from "@/components/support/SupportView";
import { Container, Loading, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Support" };

export default function SupportPage() {
  return (
    <Container>
      <PageHeader eyebrow="Support & contact" title="How can we help?">
        Send a question or a shipment complaint at any hour. Signed-in customers can follow replies here.
      </PageHeader>
      <Suspense fallback={<Loading />}>
        <SupportView />
      </Suspense>
    </Container>
  );
}
