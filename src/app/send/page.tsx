import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingForm } from "@/components/booking/BookingForm";
import { Container, Loading, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Send a Package" };

export default function SendPage() {
  return (
    <Container>
      <PageHeader eyebrow="Ship now" title="Send a package">
        Fill in the details and see your price as you go.
      </PageHeader>
      <Suspense fallback={<Loading />}>
        <BookingForm />
      </Suspense>
    </Container>
  );
}
