"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { etaText, QuoteCalculator } from "@/components/QuoteCalculator";
import { Alert, Loading } from "@/components/ui";
import { useResource } from "@/hooks/useResource";
import { money, SERVICES } from "@/lib/constants";

type Rule = {
  service: string;
  label: string;
  baseFee: number;
  perKg: number;
  includedKg: number;
  maxKg: number;
  etaDays: number;
  active: boolean;
};

export function PricingView() {
  const { data, error, loading, reload } = useResource<{ rules: Rule[] }>("/api/pricing");
  const [selected, setSelected] = useState("standard");

  const calculate = (service: string) => {
    setSelected(service);
    document.getElementById("calculator")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      {loading && !data && <Loading label="Loading current rates…" />}
      {error && (
        <Alert>
          {error} <button className="font-bold underline" onClick={reload}>Retry</button>
        </Alert>
      )}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
        {data?.rules.filter((r) => r.active).map((r) => {
          const featured = r.service === "express";
          const service = SERVICES.find((s) => s.id === r.service)!;
          return (
            <article key={r.service} className={`animate-rise flex flex-col rounded-3xl p-6 shadow-soft transition hover:-translate-y-1 ${featured ? "bg-ink text-white" : "bg-white"}`}>
              <h2 className="font-bold">{service.short}</h2>
              <p className="mt-3 text-3xl font-extrabold tracking-tight text-swift">{money(r.baseFee)}</p>
              <p className={`text-xs ${featured ? "text-white/60" : "text-muted"}`}>from · first {r.includedKg} kg</p>
              <ul className="my-5 flex-1 space-y-2 text-sm">
                {[`${money(r.perKg)} per extra kg`, `Up to ${r.maxKg} kg`, etaText(r.etaDays)].map((t) => (
                  <li key={t} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-swift" />{t}</li>
                ))}
              </ul>
              <button onClick={() => calculate(r.service)} className={featured ? "btn-orange" : "btn-light"}>Get price</button>
              <Link href={`/send?service=${r.service}`} className="mt-3 text-center text-sm font-semibold underline-offset-4 hover:underline">Book now</Link>
            </article>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-muted">Base fares exclude intercity fees, fuel surcharge and tax, which are itemised in the calculator.</p>
      <section id="calculator" className="mt-16">
        <h2 className="mb-6 text-3xl font-extrabold tracking-tight">Price calculator</h2>
        <QuoteCalculator initialService={selected} />
      </section>
    </>
  );
}
