"use client";

import { ChevronDown, Send } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Alert, Empty, Field, Loading, Select, Spinner, TextArea } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useResource } from "@/hooks/useResource";
import { TICKET_CATEGORIES } from "@/lib/constants";
import { api, RequestError } from "@/services/api";
import { TicketList, type Ticket } from "./TicketList";

export function ContactForm({
  category = "General question",
  subject = "",
  tracking = "",
  onSent,
}: {
  category?: string;
  subject?: string;
  tracking?: string;
  onSent?: () => void;
}) {
  const { user } = useAuth();
  const initial = { name: "", email: "", category, subject, message: "", trackingNumber: tracking };
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ ok?: string; error?: string }>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || user.name, email: f.email || user.email }));
  }, [user]);

  const bind = (key: keyof typeof initial) => ({
    name: key,
    value: form[key],
    error: errors[key],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setForm((f) => ({ ...f, [key]: e.target.value }));
      setErrors((x) => ({ ...x, [key]: "" }));
    },
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (form.name.trim().length < 2) found.name = "Enter your name";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) found.email = "Enter a valid email address";
    if (form.subject.trim().length < 3) found.subject = "Add a short subject";
    if (form.message.trim().length < 10) found.message = "Tell us a little more (10+ characters)";
    setErrors(found);
    setStatus({});
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const res = await api<{ ticket: { id: number } }>("/api/support", { method: "POST", body: form });
      setForm((f) => ({ ...initial, name: f.name, email: f.email, trackingNumber: "", subject: "" }));
      setStatus({
        ok: `Request #${res.ticket.id} received. ${user ? "Replies appear under “Your requests”." : "Create an account before writing next time to follow replies online."}`,
      });
      onSent?.();
    } catch (err) {
      const r = err as RequestError;
      setErrors(r.fields);
      setStatus({ error: r.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="card grid gap-4 sm:grid-cols-2">
      <Field label="Your name" {...bind("name")} />
      <Field label="Email" type="email" {...bind("email")} />
      <Select label="Topic" {...bind("category")}>
        {TICKET_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
      </Select>
      <Field label="Tracking number (optional)" {...bind("trackingNumber")} />
      <div className="sm:col-span-2"><Field label="Subject" {...bind("subject")} /></div>
      <div className="sm:col-span-2"><TextArea label="Message" maxLength={2000} {...bind("message")} /></div>
      <div className="space-y-3 sm:col-span-2">
        {status.ok && <Alert kind="success">{status.ok}</Alert>}
        {status.error && <Alert>{status.error}</Alert>}
        <button className="btn-orange w-full" disabled={busy}>
          {busy ? <Spinner /> : <Send className="h-4 w-4" />} Send request
        </button>
      </div>
    </form>
  );
}

const FAQ = [
  ["How do I track a parcel?", "Open the Track page and enter the tracking number from your booking confirmation. The timeline updates live."],
  ["Can I cancel a shipment?", "Yes, while its status is Shipment Created or Pickup Scheduled. Open it from your dashboard and choose Cancel."],
  ["How is the price calculated?", "A base fare per service, plus extra weight, an intercity fee where it applies, fuel surcharge and tax. Every line is shown before you book."],
  ["When do I pay?", "Swift does not take online payments in this version. The quoted charge is collected at pickup."],
];

export function SupportView() {
  const tracking = useSearchParams().get("tracking") ?? "";
  const { user } = useAuth();
  const [open, setOpen] = useState<number | null>(0);
  const tickets = useResource<{ tickets: Ticket[] }>(user ? "/api/support" : null);

  return (
    <>
      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <ContactForm
          key={tracking}
          tracking={tracking}
          category={tracking ? "Shipment complaint" : undefined}
          onSent={tickets.reload}
        />
        <div className="card">
          <h2 className="mb-2 text-lg font-bold">Common questions</h2>
          {FAQ.map(([q, a], i) => (
            <div key={q} className="border-b border-black/5 last:border-0">
              <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-3 py-3.5 text-left text-sm font-semibold">
                {q} <ChevronDown className={`h-4 w-4 shrink-0 text-swift transition ${open === i ? "rotate-180" : ""}`} />
              </button>
              {open === i && <p className="animate-rise pb-4 text-sm text-muted">{a}</p>}
            </div>
          ))}
        </div>
      </div>

      <section id="tickets" className="mt-10">
        <h2 className="mb-4 text-2xl font-bold">Your requests</h2>
        {!user ? (
          <Empty title="Log in to see your support history">
            <Link href="/login?next=/support" className="btn-dark mt-4">Log in</Link>
          </Empty>
        ) : tickets.loading && !tickets.data ? (
          <Loading />
        ) : tickets.error ? (
          <Alert>{tickets.error}</Alert>
        ) : (
          <TicketList tickets={tickets.data?.tickets ?? []} onChange={tickets.reload} admin={user.role === "admin"} />
        )}
      </section>
    </>
  );
}
