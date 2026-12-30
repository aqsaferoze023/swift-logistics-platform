"use client";

import { Dashboard } from "@/components/dashboard/Dashboard";
import { Container, Protected } from "@/components/ui";

export default function DashboardPage() {
  return (
    <Container>
      <Protected>
        <Dashboard />
      </Protected>
    </Container>
  );
}
