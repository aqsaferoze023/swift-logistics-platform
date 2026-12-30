import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, PageHeader } from "@/components/ui";
import { SERVICES } from "@/lib/constants";

type Props = { params: Promise<{ slug: string }> };
const find = async (params: Props["params"]) => {
  const { slug } = await params;
  return SERVICES.find((s) => s.slug === slug);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await find(params))?.name ?? "Service" };
}

export default async function ServicePage({ params }: Props) {
  const service = await find(params);
  if (!service) notFound();
  return (
    <Container>
      <Link href="/#services" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> All services
      </Link>
      <PageHeader eyebrow="Our services" title={service.name}>{service.description}</PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="card">
          <p className="text-lg leading-relaxed">{service.detail}</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {service.features.map((f) => (
              <li key={f} className="flex items-center gap-3 rounded-2xl bg-mist p-4 text-sm font-semibold">
                <Check className="h-4 w-4 text-swift" /> {f}
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={`/send?service=${service.id}`} className="btn-orange">Ship with {service.short} <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/pricing#calculator" className="btn-light">Calculate a price</Link>
          </div>
        </div>
        <nav className="card self-start" aria-label="Other services">
          <h2 className="mb-3 font-bold">Other services</h2>
          {SERVICES.filter((s) => s.id !== service.id).map((s) => (
            <Link key={s.id} href={`/services/${s.slug}`} className="flex items-center justify-between rounded-2xl px-3 py-3 text-sm font-semibold hover:bg-mist">
              {s.name} <ArrowRight className="h-4 w-4 text-swift" />
            </Link>
          ))}
        </nav>
      </div>
    </Container>
  );
}
