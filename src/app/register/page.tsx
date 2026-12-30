import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { Container, Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Register" };

export default function RegisterPage() {
  return (
    <Container>
      <Suspense fallback={<Loading />}>
        <AuthForm mode="register" />
      </Suspense>
    </Container>
  );
}
