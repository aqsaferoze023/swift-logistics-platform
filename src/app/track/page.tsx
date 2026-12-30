import type { Metadata } from "next";
import { Suspense } from "react";
import { TrackView } from "@/components/tracking/TrackView";
import { Container, Loading, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Track Shipment" };

export default function TrackPage() {
  return (
    <Container className="!max-w-4xl">
      <PageHeader eyebrow="Real-time tracking" title="Track your shipment">
        Enter your tracking number to see where your parcel is.
      </PageHeader>
      <Suspense fallback={<Loading />}>
        <TrackView />
      </Suspense>
    </Container>
  );
}
