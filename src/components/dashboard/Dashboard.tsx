"use client";

import { Bell, CheckCircle2, Clock, Package, Plus, Search, Settings, Truck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Empty, Loading, PageHeader, StatusBadge } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useResource } from "@/hooks/useResource";
import { CANCELLABLE, formatDate, formatDateTime, money, type ShipmentStatus } from "@/lib/constants";
import { api } from "@/services/api";

export type ShipmentRow = {
  id: number;
  trackingNumber: string;
  senderName: string;
  receiverName: string;
  pickupAddress: string;
  deliveryAddress: string;
  price: number;
  status: ShipmentStatus;
  estimatedDelivery: string;
  createdAt: string;
};
type Note = { id: number; title: string; body: string; href: string; read: boolean; createdAt: string };

const FILTERS = [
  { key: "all", label: "Total Shipments", icon: Package, match: () => true },
  { key: "pending", label: "Pending", icon: Clock, match: (s: ShipmentStatus) => CANCELLABLE.includes(s) },
  { key: "transit", label: "In Transit", icon: Truck, match: (s: ShipmentStatus) => ["picked_up", "sorting_center", "in_transit", "out_for_delivery"].includes(s) },
  { key: "delivered", label: "Delivered", icon: CheckCircle2, match: (s: ShipmentStatus) => s === "delivered" },
] as const;

export function Dashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const shipments = useResource<{ shipments: ShipmentRow[] }>("/api/shipments");
  const notes = useResource<{ notifications: Note[] }>("/api/notifications");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [query, setQuery] = useState("");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const all = shipments.data?.shipments ?? [];
  const active = FILTERS.find((f) => f.key === filter)!;
  const q = query.trim().toLowerCase();
  const rows = all.filter((s) => active.match(s.status) && (!q || `${s.trackingNumber} ${s.receiverName} ${s.deliveryAddress} ${s.pickupAddress}`.toLowerCase().includes(q)));
  const unread = notes.data?.notifications.filter((n) => !n.read).length ?? 0;

  const track = (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return setCodeError("Enter a tracking number.");
    router.push(`/track?number=${encodeURIComponent(code.trim().toUpperCase())}`);
  };

  const cancel = async (id: number) => {
    setBusyId(id);
    setActionError("");
    try {
      await api(`/api/shipments/${id}`, { method: "PATCH", body: { action: "cancel" } });
      shipments.reload();
      notes.reload();
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusyId(null);
      setConfirmId(null);
    }
  };

  const markRead = async () => {
    try {
      await api("/api/notifications", { method: "PATCH" });
      notes.reload();
    } catch (e) {
      setActionError((e as Error).message);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Your dashboard"
        title={`Hello, ${user?.name.split(" ")[0]}.`}
        action={
          <div className="flex gap-3">
            <Link href="/dashboard/settings" className="btn-light !bg-white"><Settings className="h-4 w-4" /> Settings</Link>
            <Link href="/send" className="btn-orange"><Plus className="h-4 w-4" /> New shipment</Link>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {FILTERS.map((f) => (
          <button key={f.key} onClick={() => setFilter(f.key)} aria-pressed={filter === f.key} className={`rounded-3xl p-5 text-left shadow-soft transition hover:-translate-y-1 ${filter === f.key ? "bg-ink text-white" : "bg-white"}`}>
            <f.icon className="h-6 w-6 text-swift" />
            <p className="mt-3 text-4xl font-extrabold tabular-nums">{shipments.data ? all.filter((s) => f.match(s.status)).length : "–"}</p>
            <p className={`text-sm ${filter === f.key ? "text-white/60" : "text-muted"}`}>{f.label}</p>
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-4 flex items-center gap-2 font-bold"><Search className="h-5 w-5 text-swift" /> Tracking search</h2>
          <form onSubmit={track} noValidate className="flex gap-2">
            <input className="input font-mono uppercase" value={code} onChange={(e) => (setCode(e.target.value), setCodeError(""))} placeholder="Tracking number" aria-label="Tracking number" />
            <button className="btn-dark">Track</button>
          </form>
          {codeError && <p role="alert" className="mt-2 text-xs font-medium text-red-600">{codeError}</p>}
          <h3 className="mb-2 mt-6 text-sm font-bold">Recent shipments</h3>
          {all.length ? (
            <ul className="space-y-2">
              {all.slice(0, 3).map((s) => (
                <li key={s.id}>
                  <Link href={`/dashboard/shipments/${s.id}`} className="flex items-center justify-between gap-3 rounded-2xl bg-mist px-4 py-3 text-sm hover:bg-[#eae7e6]">
                    <span className="min-w-0 truncate"><span className="font-mono font-bold">{s.trackingNumber}</span> · {s.receiverName}</span>
                    <StatusBadge status={s.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">{shipments.loading ? "Loading…" : "Nothing yet."}</p>
          )}
        </div>

        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold">
              <Bell className="h-5 w-5 text-swift" /> Notifications
              {unread > 0 && <span className="rounded-full bg-swift px-2 text-xs text-white">{unread}</span>}
            </h2>
            {unread > 0 && <button onClick={markRead} className="text-xs font-bold text-swift hover:underline">Mark all read</button>}
          </div>
          {notes.loading && !notes.data ? (
            <Loading />
          ) : notes.error ? (
            <Alert>{notes.error}</Alert>
          ) : notes.data?.notifications.length ? (
            <ul className="max-h-64 space-y-2 overflow-auto">
              {notes.data.notifications.map((n) => (
                <li key={n.id}>
                  <Link href={n.href} className={`block rounded-2xl px-4 py-3 text-sm ${n.read ? "bg-mist" : "bg-swift/10"}`}>
                    <span className="flex justify-between gap-2 font-bold">{n.title}<time className="shrink-0 text-xs font-normal text-muted">{formatDateTime(n.createdAt)}</time></span>
                    <span className="text-muted">{n.body}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="All quiet">Updates about your shipments appear here.</Empty>
          )}
        </div>
      </div>

      <section className="card mt-6" id="history">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Booking history</h2>
          <input className="input !w-full sm:!w-72" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search number, name or address" aria-label="Search history" />
        </div>
        {(actionError || shipments.error) && <div className="mb-3"><Alert>{actionError || shipments.error}</Alert></div>}
        {shipments.loading && !shipments.data ? (
          <Loading />
        ) : !rows.length ? (
          <Empty title={all.length ? "No shipments match" : "You haven't booked anything yet"}>
            {all.length ? (
              <button className="btn-light mt-4" onClick={() => (setFilter("all"), setQuery(""))}>Clear filters</button>
            ) : (
              <Link href="/send" className="btn-orange mt-4">Book your first shipment</Link>
            )}
          </Empty>
        ) : (
          <ul className="divide-y divide-black/5">
            {rows.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2"><span className="font-mono font-bold">{s.trackingNumber}</span><StatusBadge status={s.status} /></p>
                  <p className="mt-1 truncate text-sm text-muted">To {s.receiverName}, {s.deliveryAddress}</p>
                  <p className="text-xs text-muted">{money(s.price)} · Booked {formatDate(s.createdAt)} · ETA {formatDate(s.estimatedDelivery)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/dashboard/shipments/${s.id}`} className="btn-light !px-4 !py-2">Details</Link>
                  <Link href={`/track?number=${s.trackingNumber}`} className="btn-dark !px-4 !py-2">Track</Link>
                  {CANCELLABLE.includes(s.status) && (
                    <button
                      disabled={busyId === s.id}
                      onClick={() => (confirmId === s.id ? cancel(s.id) : setConfirmId(s.id))}
                      className={`btn !px-4 !py-2 ${confirmId === s.id ? "bg-red-600 text-white" : "bg-red-50 text-red-700"}`}
                    >
                      {busyId === s.id ? "Cancelling…" : confirmId === s.id ? "Confirm cancel" : "Cancel"}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
