"use client";

import { AdminPanel } from "@/components/admin/AdminPanel";
import { Container, Protected } from "@/components/ui";

export default function AdminPage() {
  return (
    <Container>
      <Protected admin>
        <AdminPanel />
      </Protected>
    </Container>
  );
}
