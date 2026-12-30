"use client";

import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Timeline, type HistoryItem } from "@/components/tracking/Timeline";
import { Alert, Field, Loading, Spinner, StatusBadge, TextArea } from "@/components/ui";
import { useResource } from "@/hooks/useResource";
import { CANCELLABLE, formatDate, money, serviceName, type ShipmentStatus } from "@/lib/constants";
import { api, RequestError } from "@/services/api";

type Full = {
  id: number;
  trackingNumber: string;
  status: ShipmentStatus;
  senderName: string;
  senderPhone: string;
  pickupAddress: string;
  receiverName: string;
  receiverPhone: string;
  deliveryAddress: string;
  packageType: string;
  weightKg: number;
  description: string;
  service: string;
  pickupDate: string;
  estimatedDelivery: string;
  price: number;
  priceBreakdown: { label: string; amount: number }[];
};

const EDITABLE = ["senderName", "senderPhone", "receiverName", "receiverPhone", "description"] as const;
const LABELS = { senderName: "Sender name", senderPhone: "Sender phone", receiverName: "Receiver name", receiverPhone: "Receiver phone", description: "Package description" };

export function ShipmentDetails({ id }: { id: string }) {
  const router = useRouter();
  const { data, error, loading, reload } = useResource<{ shipment: Full; events: (Omit<HistoryItem, "at"> & { createdAt: string })[] }>(`/api/shipments/${encodeURIComponent(id)}`);
  const [edit, setEdit] = useState<Record<string, string> | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ ok?: string; error?: string }>({});
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  if (loading && !data) return <Loading />;
  if (!data) {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <Alert>{error || "Shipment not found."}</Alert>
        <Link href="/dashboard" className="btn-dark">Back to dashboard</Link>
      </div>
    );
  }
  const s = data.shipment;
  const canChange = CANCELLABLE.includes(s.status);

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    setStatus({});
    setErrors({});
    try {
      await fn();
      setStatus({ ok });
      setEdit(null);
      setConfirm(false);
      reload();
    } catch (e) {
      const r = e as RequestError;
      setErrors(r.fields ?? {});
      setStatus({ error: r.message });
    } finally {
      setBusy(false);
    }
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    void run(() => api(`/api/shipments/${s.id}`, { method: "PATCH", body: edit }), "Changes saved.");
  };

  const remove = async () => {
    if (!confirm) return setConfirm(true);
    setBusy(true);
    try {
      await api(`/api/shipments/${s.id}`, { method: "DELETE" });
      router.push("/dashboard");
    } catch (e) {
      setStatus({ error: (e as Error).message });
      setBusy(false);
    }
  };

  const info: [string, string][] = [
    ["Service", serviceName(s.service)],
    ["Package", `${s.packageType} · ${s.weightKg} kg`],
    ["Pickup date", formatDate(s.pickupDate)],
    ["Estimated delivery", s.status === "cancelled" ? "—" : formatDate(s.estimatedDelivery)],
  ];

  return (
    <>
      <Link href="/dashboard" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" /> Dashboard</Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">Shipment details</p>
          <h1 className="mt-2 font-mono text-3xl font-bold sm:text-4xl">{s.trackingNumber}</h1>
        </div>
        <StatusBadge status={s.status} />
      </div>
      <div className="mb-5 space-y-2">
        {status.ok && <Alert kind="success">{status.ok}</Alert>}
        {status.error && <Alert>{status.error}</Alert>}
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[1.7fr_1fr]">
        <div className="space-y-6">
          <div className="card">
            <Timeline status={s.status} history={data.events.map((e) => ({ ...e, at: e.createdAt }))} />
          </div>
          <div className="card">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <p className="eyebrow">Sender</p>
                <p className="mt-2 font-bold">{s.senderName}</p>
                <p className="text-sm text-muted">{s.senderPhone}<br />{s.pickupAddress}</p>
              </div>
              <div>
                <p className="eyebrow">Receiver</p>
                <p className="mt-2 font-bold">{s.receiverName}</p>
                <p className="text-sm text-muted">{s.receiverPhone}<br />{s.deliveryAddress}</p>
              </div>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {info.map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-mist p-3">
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd className="text-sm font-bold">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm"><span className="font-bold">Description: </span>{s.description}</p>
            {edit && (
              <form onSubmit={save} noValidate className="mt-6 grid gap-4 border-t border-black/5 pt-5 sm:grid-cols-2">
                {EDITABLE.map((k) => (
                  <div key={k} className={k === "description" ? "sm:col-span-2" : ""}>
                    {k === "description" ? (
                      <TextArea label={LABELS[k]} name={k} value={edit[k]} error={errors[k]} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} />
                    ) : (
                      <Field label={LABELS[k]} name={k} value={edit[k]} error={errors[k]} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} />
                    )}
                  </div>
                ))}
                <div className="flex gap-3 sm:col-span-2">
                  <button className="btn-orange" disabled={busy}>{busy && <Spinner />} Save changes</button>
                  <button type="button" className="btn-light" onClick={() => (setEdit(null), setErrors({}))}>Discard</button>
                </div>
              </form>
            )}
          </div>
        </div>
        <aside className="space-y-6">
          <div className="card">
            <h2 className="font-bold">Charges</h2>
            <dl className="mt-3 divide-y divide-black/5 text-sm">
              {s.priceBreakdown.map((l) => (
                <div key={l.label} className="flex justify-between gap-3 py-2"><dt className="text-muted">{l.label}</dt><dd className="font-semibold">{money(l.amount)}</dd></div>
              ))}
              <div className="flex justify-between py-3 text-lg font-extrabold"><dt>Total</dt><dd className="text-swift">{money(s.price)}</dd></div>
            </dl>
          </div>
          <div className="card flex flex-col gap-3">
            <Link href={`/track?number=${s.trackingNumber}`} className="btn-dark">Track package</Link>
            <Link href={`/support?tracking=${s.trackingNumber}`} className="btn-light">Report a problem</Link>
            {canChange && !edit && (
              <button className="btn-light" onClick={() => setEdit(Object.fromEntries(EDITABLE.map((k) => [k, s[k]])))}>
                <Pencil className="h-4 w-4" /> Edit contact details
              </button>
            )}
            {canChange && (
              <button
                disabled={busy}
                className={`btn ${confirm ? "bg-red-600 text-white" : "bg-red-50 text-red-700"}`}
                onClick={() => (confirm ? run(() => api(`/api/shipments/${s.id}`, { method: "PATCH", body: { action: "cancel" } }), "Shipment cancelled.") : setConfirm(true))}
              >
                {confirm ? "Confirm cancellation" : "Cancel shipment"}
              </button>
            )}
            {s.status === "cancelled" && (
              <button disabled={busy} onClick={remove} className={`btn ${confirm ? "bg-red-600 text-white" : "bg-red-50 text-red-700"}`}>
                {confirm ? "Confirm delete" : "Delete from history"}
              </button>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
