"use client";

import { use } from "react";
import { ShipmentDetails } from "@/components/dashboard/ShipmentDetails";
import { Container, Protected } from "@/components/ui";

export default function ShipmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Container>
      <Protected>
        <ShipmentDetails id={id} />
      </Protected>
    </Container>
  );
}
