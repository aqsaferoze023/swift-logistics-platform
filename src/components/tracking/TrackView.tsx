"use client";

import { MapPin, Search } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Alert, Loading, Spinner, StatusBadge } from "@/components/ui";
import { formatDate, serviceName, type ShipmentStatus } from "@/lib/constants";
import { api } from "@/services/api";
import { Timeline, type HistoryItem } from "./Timeline";

type Party = { name: string; phone: string; address: string };
export type Tracking = {
  trackingNumber: string;
  shipmentId: number | null;
  status: ShipmentStatus;
  service: string;
  packageType: string;
  weightKg: number;
  estimatedDelivery: string;
  sender: Party;
  receiver: Party;
  history: HistoryItem[];
};

function PartyCard({ title, party }: { title: string; party: Party }) {
  return (
    <div className="rounded-2xl bg-mist p-4">
      <p className="eyebrow">{title}</p>
      <p className="mt-2 font-bold">{party.name}</p>
      <p className="text-sm text-muted">{party.phone}</p>
      <p className="mt-1 flex items-start gap-1.5 text-sm text-muted">
        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-swift" /> {party.address}
      </p>
    </div>
  );
}

export function TrackView() {
  const router = useRouter();
  const number = useSearchParams().get("number")?.trim().toUpperCase() ?? "";
  const [input, setInput] = useState(number);
  const [data, setData] = useState<Tracking | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setInput(number);
    setData(null);
    setError("");
    setLive(false);
    if (!number) return;
    let active = true;
    let source: EventSource | null = null;
    setBusy(true);
    api<{ tracking: Tracking }>(`/api/tracking/${encodeURIComponent(number)}`)
      .then((d) => {
        if (!active) return;
        setData(d.tracking);
        source = new EventSource(`/api/tracking/${encodeURIComponent(number)}/stream`);
        source.onopen = () => setLive(true);
        source.onmessage = (e) => setData(JSON.parse(e.data));
        source.onerror = () => setLive(false);
      })
      .catch((e: Error) => active && setError(e.message))
      .finally(() => active && setBusy(false));
    return () => {
      active = false;
      source?.close();
    };
  }, [number, attempt]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const code = input.trim().toUpperCase();
    if (!code) return setError("Enter your tracking number.");
    if (code === number) return setAttempt((a) => a + 1);
    router.push(`/track?number=${encodeURIComponent(code)}`);
  };

  return (
    <>
      <form onSubmit={submit} noValidate className="flex max-w-xl items-center gap-2 rounded-full bg-white p-2 pl-6 shadow-pill">
        <Search className="h-5 w-5 shrink-0 text-swift" />
        <input
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setError("");
          }}
          placeholder="SW + 10 characters"
          aria-label="Tracking number"
          className="min-w-0 flex-1 bg-transparent px-2 py-2 font-mono uppercase outline-none"
        />
        <button className="btn-orange" disabled={busy}>
          {busy && <Spinner />} Track
        </button>
      </form>

      <div className="mt-8" aria-live="polite">
        {error && <div className="max-w-xl"><Alert>{error}</Alert></div>}
        {busy && <Loading label="Finding your shipment…" />}
        {!number && !error && (
          <p className="text-sm text-muted">
            Your tracking number is shown on the booking confirmation and in your{" "}
            <Link href="/dashboard" className="font-semibold text-swift hover:underline">dashboard</Link>.
          </p>
        )}
        {data && (
          <div className="card animate-rise">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="eyebrow">Tracking number</p>
                <h2 className="mt-1 font-mono text-2xl font-bold">{data.trackingNumber}</h2>
                <p className="mt-1 text-sm text-muted">{serviceName(data.service)} · {data.packageType} · {data.weightKg} kg</p>
              </div>
              <div className="text-right">
                <StatusBadge status={data.status} />
                <p className="mt-2 text-sm text-muted">{data.status === "delivered" ? "Delivered" : "Estimated delivery"}</p>
                <p className="font-bold">
                  {data.status === "cancelled"
                    ? "—"
                    : data.status === "delivered"
                      ? formatDate(data.history.at(-1)!.at)
                      : formatDate(data.estimatedDelivery)}
                </p>
              </div>
            </div>
            <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-muted">
              <span className={`h-2 w-2 rounded-full ${live ? "animate-pulse bg-emerald-500" : "bg-black/20"}`} />
              {live ? "Live — updates appear automatically" : "Connecting for live updates…"}
            </p>
            <div className="my-6 grid gap-3 sm:grid-cols-2">
              <PartyCard title="Sender" party={data.sender} />
              <PartyCard title="Receiver" party={data.receiver} />
            </div>
            <Timeline status={data.status} history={data.history} />
            <div className="mt-6 flex flex-wrap gap-3">
              {data.shipmentId && <Link href={`/dashboard/shipments/${data.shipmentId}`} className="btn-dark">Manage shipment</Link>}
              <Link href={`/support?tracking=${data.trackingNumber}`} className="btn-light">Report a problem</Link>
            </div>
            {!data.shipmentId && <p className="mt-3 text-xs text-muted">Contact details are partly hidden. Log in as the sender to see them in full.</p>}
          </div>
        )}
      </div>
    </>
  );
}
