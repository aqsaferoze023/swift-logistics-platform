"use client";

import { ArrowRight, Calculator } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { LocationInput } from "@/components/LocationInput";
import { Alert, Field, Select, Spinner } from "@/components/ui";
import { money, SERVICES } from "@/lib/constants";
import { api, RequestError } from "@/services/api";

export type Quote = {
  service: string;
  serviceLabel: string;
  zone: string;
  etaDays: number;
  total: number;
  breakdown: { label: string; amount: number }[];
};

export const etaText = (days: number) => (days === 0 ? "Same day" : days === 1 ? "Next business day" : `About ${days} business days`);

export function Breakdown({ quote }: { quote: Quote }) {
  return (
    <div className="animate-rise">
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-sm text-muted">{quote.zone} · {etaText(quote.etaDays)}</span>
        <span className="text-4xl font-extrabold tracking-tight text-swift">{money(quote.total)}</span>
      </div>
      <dl className="mt-4 divide-y divide-black/5 text-sm">
        {quote.breakdown.map((l) => (
          <div key={l.label} className="flex justify-between gap-4 py-2">
            <dt className="text-muted">{l.label}</dt>
            <dd className="font-semibold tabular-nums">{money(l.amount)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function QuoteCalculator({ initialService = "standard" }: { initialService?: string }) {
  const router = useRouter();
  const [form, setForm] = useState({ pickupAddress: "", deliveryAddress: "", weightKg: "", service: initialService });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm((f) => ({ ...f, service: initialService }));
    setQuote(null);
  }, [initialService]);

  const set = (key: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
    setQuote(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (form.pickupAddress.trim().length < 3) next.pickupAddress = "Enter a pickup location";
    if (form.deliveryAddress.trim().length < 3) next.deliveryAddress = "Enter a delivery location";
    if (!(Number(form.weightKg) > 0)) next.weightKg = "Enter the weight in kg";
    setErrors(next);
    setError("");
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      const res = await api<{ quote: Quote }>("/api/pricing/calculate", { method: "POST", body: form });
      setQuote(res.quote);
    } catch (err) {
      const r = err as RequestError;
      setErrors(r.fields ?? {});
      setError(r.message);
    } finally {
      setBusy(false);
    }
  };

  const book = () =>
    router.push(
      `/send?${new URLSearchParams({ pickup: form.pickupAddress, delivery: form.deliveryAddress, weight: form.weightKg, service: form.service })}`,
    );

  return (
    <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
      <form onSubmit={submit} noValidate className="card grid content-start gap-4 sm:grid-cols-2">
        {(["pickupAddress", "deliveryAddress"] as const).map((key) => (
          <label key={key} className="block">
            <span className="mb-1.5 block text-xs font-semibold text-ink/70">{key === "pickupAddress" ? "Pickup location" : "Delivery location"}</span>
            <LocationInput className="input" value={form[key]} onValue={(v) => set(key, v)} placeholder="Street, City" aria-invalid={!!errors[key]} />
            {errors[key] && <span className="mt-1 block text-xs font-medium text-red-600" role="alert">{errors[key]}</span>}
          </label>
        ))}
        <Field label="Package weight (kg)" name="weightKg" type="number" min="0.1" step="0.1" value={form.weightKg} error={errors.weightKg} onChange={(e) => set("weightKg", e.target.value)} placeholder="2.5" />
        <Select label="Delivery type" name="service" value={form.service} error={errors.service} onChange={(e) => set("service", e.target.value)}>
          {SERVICES.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </Select>
        <div className="space-y-3 sm:col-span-2">
          {error && <Alert>{error}</Alert>}
          <button className="btn-orange w-full" disabled={busy}>
            {busy ? <Spinner /> : <Calculator className="h-4 w-4" />} Calculate price
          </button>
        </div>
      </form>
      <div className="card flex flex-col justify-center" aria-live="polite">
        {quote ? (
          <>
            <h3 className="mb-3 text-lg font-bold">{quote.serviceLabel}</h3>
            <Breakdown quote={quote} />
            <button onClick={book} className="btn-dark mt-5">
              Book this shipment <ArrowRight className="h-4 w-4 text-swift" />
            </button>
          </>
        ) : (
          <div className="text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-swift/10"><Calculator className="h-6 w-6 text-swift" /></span>
            <h3 className="mt-4 font-bold">Your price breakdown</h3>
            <p className="mx-auto mt-1 max-w-xs text-sm text-muted">Fill in the details to see every charge before you book.</p>
          </div>
        )}
      </div>
    </div>
  );
}
