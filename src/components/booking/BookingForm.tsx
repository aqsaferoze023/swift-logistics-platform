"use client";

import { ArrowRight, CheckCircle2, Copy, Lock } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { LocationInput } from "@/components/LocationInput";
import { Breakdown, type Quote } from "@/components/QuoteCalculator";
import { Alert, Field, Select, Spinner, TextArea } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { formatDate, money, PACKAGE_TYPES, SERVICE_IDS, SERVICES } from "@/lib/constants";
import { api, RequestError } from "@/services/api";

const DRAFT = "swift-booking-draft";
const localToday = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);

const EMPTY = {
  senderName: "",
  senderPhone: "",
  pickupAddress: "",
  receiverName: "",
  receiverPhone: "",
  deliveryAddress: "",
  packageType: "Parcel",
  weightKg: "",
  description: "",
  service: "standard",
  pickupDate: "",
};
type Form = typeof EMPTY;

type Booked = { id: number; trackingNumber: string; price: number; estimatedDelivery: string };

function validate(f: Form) {
  const e: Record<string, string> = {};
  const phone = /^\+?[0-9\s\-().]{7,20}$/;
  if (f.senderName.trim().length < 2) e.senderName = "Enter the sender's name";
  if (!phone.test(f.senderPhone.trim())) e.senderPhone = "Enter a valid phone number";
  if (f.pickupAddress.trim().length < 3) e.pickupAddress = "Enter the pickup address";
  if (f.receiverName.trim().length < 2) e.receiverName = "Enter the receiver's name";
  if (!phone.test(f.receiverPhone.trim())) e.receiverPhone = "Enter a valid phone number";
  if (f.deliveryAddress.trim().length < 3) e.deliveryAddress = "Enter the delivery address";
  if (!(Number(f.weightKg) > 0)) e.weightKg = "Enter the weight in kg";
  if (f.description.trim().length < 3) e.description = "Describe the package";
  if (!f.pickupDate) e.pickupDate = "Choose a pickup date";
  else if (f.pickupDate < localToday()) e.pickupDate = "Pickup date cannot be in the past";
  return e;
}

function Group({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <fieldset className="card">
      <legend className="sr-only">{title}</legend>
      <h2 className="mb-5 flex items-center gap-3 text-lg font-bold">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-swift text-sm text-white">{step}</span>
        {title}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

export function BookingForm() {
  const params = useSearchParams();
  const router = useRouter();
  const { user, loading } = useAuth();
  const [form, setForm] = useState<Form>(EMPTY);
  const [ready, setReady] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState("");
  const [quoting, setQuoting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [booked, setBooked] = useState<Booked | null>(null);
  const [copied, setCopied] = useState(false);

  // Restore an unfinished booking, then apply values passed in from the home page or calculator.
  useEffect(() => {
    let draft: Partial<Form> = {};
    try {
      draft = JSON.parse(sessionStorage.getItem(DRAFT) ?? "{}");
    } catch {
      // ignore a corrupt draft
    }
    const service = params.get("service");
    setForm((f) => ({
      ...f,
      ...draft,
      ...(params.get("pickup") ? { pickupAddress: params.get("pickup")! } : {}),
      ...(params.get("delivery") ? { deliveryAddress: params.get("delivery")! } : {}),
      ...(params.get("weight") ? { weightKg: params.get("weight")! } : {}),
      ...(service && (SERVICE_IDS as string[]).includes(service) ? { service } : {}),
    }));
    setReady(true);
  }, [params]);

  useEffect(() => {
    if (!user) return;
    setForm((f) => ({
      ...f,
      senderName: f.senderName || user.name,
      senderPhone: f.senderPhone || user.phone,
      pickupAddress: f.pickupAddress || user.address,
    }));
  }, [user, ready]);

  useEffect(() => {
    if (ready && !booked) sessionStorage.setItem(DRAFT, JSON.stringify(form));
  }, [form, ready, booked]);

  // Live price preview.
  const { pickupAddress, deliveryAddress, weightKg, service } = form;
  useEffect(() => {
    if (pickupAddress.trim().length < 3 || deliveryAddress.trim().length < 3 || !(Number(weightKg) > 0)) {
      setQuote(null);
      setQuoteError("");
      return;
    }
    let active = true;
    setQuoting(true);
    const t = setTimeout(() => {
      api<{ quote: Quote }>("/api/pricing/calculate", { method: "POST", body: { pickupAddress, deliveryAddress, weightKg, service } })
        .then((d) => active && (setQuote(d.quote), setQuoteError("")))
        .catch((e: Error) => active && (setQuote(null), setQuoteError(e.message)))
        .finally(() => active && setQuoting(false));
    }, 450);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [pickupAddress, deliveryAddress, weightKg, service]);

  const update = (key: keyof Form, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };
  const bind = (key: keyof Form) => ({
    name: key,
    value: form[key],
    error: errors[key],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => update(key, e.target.value),
  });

  const address = (key: "pickupAddress" | "deliveryAddress", label: string) => (
    <label className="block sm:col-span-2">
      <span className="mb-1.5 block text-xs font-semibold text-ink/70">{label}</span>
      <LocationInput id={key} className="input" value={form[key]} onValue={(v) => update(key, v)} placeholder="Street and number, City" aria-invalid={!!errors[key]} />
      {errors[key] && <span className="mt-1 block text-xs font-medium text-red-600" role="alert">{errors[key]}</span>}
    </label>
  );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    setError("");
    const first = Object.keys(found)[0];
    if (first) {
      setError("Please complete the highlighted fields.");
      document.getElementById(first)?.focus();
      return;
    }
    if (!user) {
      router.push("/login?next=/send");
      return;
    }
    setBusy(true);
    try {
      const res = await api<{ shipment: Booked }>("/api/shipments", { method: "POST", body: form });
      sessionStorage.removeItem(DRAFT);
      setBooked(res.shipment);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const r = err as RequestError;
      if (r.status === 401) return router.push("/login?next=/send");
      setErrors(r.fields);
      setError(r.message);
    } finally {
      setBusy(false);
    }
  };

  if (booked) {
    return (
      <div className="card animate-rise mx-auto max-w-xl text-center" role="status">
        <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
        <h2 className="mt-4 text-3xl font-extrabold tracking-tight">Booking confirmed</h2>
        <p className="mt-2 text-muted">Your shipment has been created. Keep this tracking number:</p>
        <button
          onClick={() => navigator.clipboard?.writeText(booked.trackingNumber).then(() => setCopied(true))}
          className="mx-auto mt-5 flex items-center gap-3 rounded-2xl bg-cream px-6 py-4 font-mono text-xl font-bold tracking-wider"
        >
          {booked.trackingNumber} <Copy className="h-4 w-4 text-swift" />
        </button>
        <p className="mt-1 h-4 text-xs text-emerald-600">{copied && "Copied"}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl bg-mist p-4">
            <p className="text-muted">Total (pay at pickup)</p>
            <p className="text-lg font-bold">{money(booked.price)}</p>
          </div>
          <div className="rounded-2xl bg-mist p-4">
            <p className="text-muted">Estimated delivery</p>
            <p className="text-lg font-bold">{formatDate(booked.estimatedDelivery)}</p>
          </div>
        </div>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href={`/dashboard/shipments/${booked.id}`} className="btn-orange">View shipment</Link>
          <Link href={`/track?number=${booked.trackingNumber}`} className="btn-dark">Track package</Link>
          <button
            className="btn-light"
            onClick={() => {
              setBooked(null);
              setCopied(false);
              setForm(EMPTY);
              setQuote(null);
              router.replace("/send");
            }}
          >
            Book another
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
      <div className="space-y-6">
        <Group step={1} title="Sender">
          <Field label="Sender name" autoComplete="name" {...bind("senderName")} />
          <Field label="Sender phone" type="tel" autoComplete="tel" placeholder="+1 555 010 2000" {...bind("senderPhone")} />
          {address("pickupAddress", "Pickup address")}
        </Group>
        <Group step={2} title="Receiver">
          <Field label="Receiver name" {...bind("receiverName")} />
          <Field label="Receiver phone" type="tel" {...bind("receiverPhone")} />
          {address("deliveryAddress", "Delivery address")}
        </Group>
        <Group step={3} title="Package & schedule">
          <Select label="Package type" {...bind("packageType")}>
            {PACKAGE_TYPES.map((t) => <option key={t}>{t}</option>)}
          </Select>
          <Field label="Package weight (kg)" type="number" min="0.1" step="0.1" {...bind("weightKg")} />
          <div className="sm:col-span-2">
            <TextArea label="Package description" placeholder="What's inside? Any handling notes?" maxLength={500} {...bind("description")} />
          </div>
          <Select label="Delivery speed" {...bind("service")}>
            {SERVICES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          <Field label="Preferred pickup date" type="date" min={localToday()} {...bind("pickupDate")} />
        </Group>
      </div>

      <aside className="card lg:sticky lg:top-28" aria-live="polite">
        <h2 className="mb-4 flex items-center justify-between text-lg font-bold">
          Price summary {quoting && <Spinner className="h-4 w-4 text-swift" />}
        </h2>
        {quote ? <Breakdown quote={quote} /> : quoteError ? <Alert>{quoteError}</Alert> : <p className="text-sm text-muted">Add both addresses and a weight to see your price breakdown.</p>}
        <p className="mt-4 text-xs text-muted">Zones are estimated from the city at the end of each address. No online payment is taken.</p>
        {error && <div className="mt-4"><Alert>{error}</Alert></div>}
        <button className="btn-orange mt-5 w-full !py-4" disabled={busy || loading}>
          {busy ? <Spinner /> : !user && !loading ? <Lock className="h-4 w-4" /> : null}
          {user || loading ? "Confirm booking" : "Log in to book"} <ArrowRight className="h-4 w-4" />
        </button>
        {!user && !loading && <p className="mt-3 text-center text-xs text-muted">Your details are kept while you sign in.</p>}
      </aside>
    </form>
  );
}
