import Link from "next/link";
import { Container } from "@/components/ui";

export default function NotFound() {
  return (
    <Container className="text-center">
      <p className="text-8xl font-extrabold text-swift">404</p>
      <h1 className="mt-4 text-3xl font-bold">This parcel took a wrong turn.</h1>
      <p className="mt-2 text-muted">The page you’re looking for doesn’t exist.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/" className="btn-dark">Back home</Link>
        <Link href="/track" className="btn-orange">Track a package</Link>
      </div>
    </Container>
  );
}
