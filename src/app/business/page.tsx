import { ArrowRight, Boxes, ClipboardList, MessagesSquare, Radar } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/support/SupportView";
import { Container, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Business Solutions" };

const SOLUTIONS = [
  { icon: Boxes, title: "Heavier volumes", text: "The Business service accepts parcels up to 500 kg with a lower per-kilo rate.", href: "/services/business", cta: "About the service" },
  { icon: ClipboardList, title: "One booking history", text: "Every shipment your account books is kept with its price and timeline.", href: "/dashboard", cta: "Open dashboard" },
  { icon: Radar, title: "Live visibility", text: "Share a tracking number and your customer can watch the parcel move.", href: "/track", cta: "Try tracking" },
  { icon: MessagesSquare, title: "Traceable support", text: "Complaints are linked to the shipment and answered in one thread.", href: "/support", cta: "Go to support" },
];

export default function BusinessPage() {
  return (
    <Container>
      <PageHeader
        eyebrow="Swift for business"
        title={<>Logistics that grows <span className="text-swift">with you.</span></>}
        action={
          <div className="flex gap-3">
            <a href="#quote" className="btn-orange">Talk to us <ArrowRight className="h-4 w-4" /></a>
            <Link href="/send?service=business" className="btn-dark">Book freight</Link>
          </div>
        }
      >
        For shops, workshops and teams that send parcels every week.
      </PageHeader>
      <div className="grid gap-5 sm:grid-cols-2">
        {SOLUTIONS.map((s) => (
          <article key={s.title} className="card group transition hover:-translate-y-1 hover:shadow-pill">
            <s.icon className="h-8 w-8 text-swift" />
            <h2 className="mt-4 text-xl font-bold">{s.title}</h2>
            <p className="mt-2 text-sm text-muted">{s.text}</p>
            <Link href={s.href} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold">
              {s.cta} <ArrowRight className="h-4 w-4 text-swift transition group-hover:translate-x-1" />
            </Link>
          </article>
        ))}
      </div>
      <section id="quote" className="mt-16 grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">Tell us what you ship.</h2>
          <p className="mt-3 text-muted">Share your typical parcel sizes, routes and monthly volume. Your inquiry goes straight to the support team’s queue.</p>
        </div>
        <ContactForm category="Business inquiry" subject="Business account inquiry" />
      </section>
    </Container>
  );
}
