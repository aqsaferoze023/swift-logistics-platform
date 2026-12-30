"use client";

import { useEffect, useState, type FormEvent } from "react";
import { TicketList, type Ticket } from "@/components/support/TicketList";
import { Alert, Empty, Loading, PageHeader, Spinner, StatusBadge } from "@/components/ui";
import { useResource } from "@/hooks/useResource";
import { ALL_STATUSES, CANCELLABLE, formatDate, money, STATUS_FLOW, STATUS_LABELS, type ShipmentStatus } from "@/lib/constants";
import { api } from "@/services/api";
import type { ShipmentRow } from "@/components/dashboard/Dashboard";

const TABS = ["Overview", "Shipments", "Users", "Pricing", "Support"] as const;
type Tab = (typeof TABS)[number];

type Stats = {
  users: number;
  shipments: number;
  bookedValue: number;
  openTickets: number;
  subscribers: number;
  byStatus: Record<string, number>;
  recent: ShipmentRow[];
};

function Overview({ go }: { go: (t: Tab) => void }) {
  const { data, error, loading } = useResource<Stats>("/api/admin/dashboard");
  if (loading && !data) return <Loading />;
  if (!data) return <Alert>{error}</Alert>;
  const cards: [string, string | number, Tab | null][] = [
    ["Shipments", data.shipments, "Shipments"],
    ["Registered users", data.users, "Users"],
    ["Booked value", money(data.bookedValue), "Pricing"],
    ["Open tickets", data.openTickets, "Support"],
    ["Newsletter subscribers", data.subscribers, null],
  ];
  const max = Math.max(1, ...Object.values(data.byStatus));
  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {cards.map(([label, value, tab]) => (
          <button key={label} disabled={!tab} onClick={() => tab && go(tab)} className="rounded-3xl bg-white p-5 text-left shadow-soft transition enabled:hover:-translate-y-1">
            <p className="text-3xl font-extrabold">{value}</p>
            <p className="text-sm text-muted">{label}</p>
          </button>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-4 font-bold">Delivery statistics</h2>
          {ALL_STATUSES.map((s) => (
            <div key={s} className="mb-3 grid grid-cols-[130px_1fr_32px] items-center gap-3 text-xs font-semibold">
              <span>{STATUS_LABELS[s]}</span>
              <span className="h-2.5 rounded-full bg-mist"><span className="block h-full rounded-full bg-swift" style={{ width: `${((data.byStatus[s] ?? 0) / max) * 100}%` }} /></span>
              <span className="text-right">{data.byStatus[s] ?? 0}</span>
            </div>
          ))}
        </div>
        <div className="card">
          <h2 className="mb-4 font-bold">Latest bookings</h2>
          {data.recent.length ? (
            <ul className="space-y-2">
              {data.recent.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 rounded-2xl bg-mist px-4 py-3 text-sm">
                  <span className="min-w-0 truncate"><b className="font-mono">{s.trackingNumber}</b> · {s.senderName} → {s.receiverName}</span>
                  <StatusBadge status={s.status} />
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No bookings yet" />
          )}
        </div>
      </div>
    </>
  );
}

function ShipmentAdminRow({ s, onChange }: { s: ShipmentRow; onChange: () => void }) {
  const index = STATUS_FLOW.indexOf(s.status as (typeof STATUS_FLOW)[number]);
  const options: ShipmentStatus[] = s.status === "delivered" || s.status === "cancelled" ? [] : [...STATUS_FLOW.slice(index + 1), ...(CANCELLABLE.includes(s.status) ? (["cancelled"] as const) : [])];
  const [status, setStatus] = useState<string>(options[0] ?? "");
  const [location, setLocation] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => setStatus(options[0] ?? ""), [s.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(`/api/admin/shipments/${s.id}/status`, { method: "PATCH", body: { status, location, note } });
      setLocation("");
      setNote("");
      onChange();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="rounded-3xl bg-white p-5 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2"><b className="font-mono">{s.trackingNumber}</b><StatusBadge status={s.status} /></p>
          <p className="mt-1 text-sm text-muted">{s.senderName}, {s.pickupAddress} → {s.receiverName}, {s.deliveryAddress}</p>
          <p className="text-xs text-muted">{money(s.price)} · ETA {formatDate(s.estimatedDelivery)}</p>
        </div>
        <a href={`/dashboard/shipments/${s.id}`} className="btn-light !px-4 !py-2">Details</a>
      </div>
      {options.length > 0 && (
        <form onSubmit={submit} className="mt-4 grid gap-2 md:grid-cols-[180px_1fr_1fr_auto]">
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="New status">
            {options.map((o) => <option key={o} value={o}>{STATUS_LABELS[o]}</option>)}
          </select>
          <input className="input" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location (optional)" aria-label="Location" />
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note to customer (optional)" aria-label="Note" />
          <button className="btn-orange" disabled={busy}>{busy && <Spinner />} Update</button>
        </form>
      )}
      {error && <div className="mt-2"><Alert>{error}</Alert></div>}
    </li>
  );
}

function Shipments() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const { data, error, loading, reload } = useResource<{ shipments: ShipmentRow[] }>(`/api/admin/shipments?${new URLSearchParams({ q: search, status })}`);
  return (
    <>
      <form
        className="mb-4 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (query === search) reload();
          else setSearch(query);
        }}
      >
        <input className="input !w-full !bg-white sm:!w-80" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tracking number, name or address" aria-label="Search shipments" />
        <select className="input !w-auto !bg-white" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {ALL_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
        <button className="btn-dark">{loading && <Spinner />} Search</button>
      </form>
      {error && <Alert>{error}</Alert>}
      {loading && !data ? (
        <Loading />
      ) : data?.shipments.length ? (
        <ul className="space-y-3">{data.shipments.map((s) => <ShipmentAdminRow key={s.id} s={s} onChange={reload} />)}</ul>
      ) : (
        <div className="card"><Empty title="No shipments found">Try a different search.</Empty></div>
      )}
    </>
  );
}

function Users() {
  const { data, error, loading } = useResource<{ users: { id: number; name: string; email: string; phone: string; role: string; createdAt: string; shipments: number }[] }>("/api/admin/users");
  if (loading && !data) return <Loading />;
  if (!data) return <Alert>{error}</Alert>;
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="text-xs uppercase text-muted">
          <tr>{["Name", "Email", "Phone", "Role", "Shipments", "Joined"].map((h) => <th key={h} className="pb-3 pr-4">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-black/5">
          {data.users.map((u) => (
            <tr key={u.id}>
              <td className="py-3 pr-4 font-bold">{u.name}</td>
              <td className="pr-4">{u.email}</td>
              <td className="pr-4">{u.phone || "—"}</td>
              <td className="pr-4 capitalize">{u.role}</td>
              <td className="pr-4">{u.shipments}</td>
              <td>{formatDate(u.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type Rule = Record<string, string | number | boolean> & { service: string; label: string; active: boolean };
const RULE_FIELDS = [
  ["baseFee", "Base fee ($)"],
  ["perKg", "Per extra kg ($)"],
  ["includedKg", "Included kg"],
  ["intercityFee", "Intercity fee ($)"],
  ["fuelPercent", "Fuel %"],
  ["taxPercent", "Tax %"],
  ["maxKg", "Max kg"],
  ["etaDays", "ETA (days)"],
] as const;

function RuleForm({ rule }: { rule: Rule }) {
  const [form, setForm] = useState<Rule>(rule);
  const [state, setState] = useState<{ busy?: boolean; ok?: boolean; error?: string }>({});
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setState({ busy: true });
    try {
      await api("/api/admin/pricing", { method: "PATCH", body: form });
      setState({ ok: true });
    } catch (err) {
      setState({ error: (err as Error).message });
    }
  };
  return (
    <form onSubmit={submit} className="card">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-bold">{rule.label}</h3>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-swift" checked={form.active} onChange={(e) => (setForm({ ...form, active: e.target.checked }), setState({}))} /> Active
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {RULE_FIELDS.map(([key, label]) => (
          <label key={key} className="text-xs font-semibold text-muted">
            {label}
            <input required type="number" min="0" step={key === "etaDays" ? 1 : 0.01} className="input mt-1" value={String(form[key])} onChange={(e) => (setForm({ ...form, [key]: e.target.value }), setState({}))} />
          </label>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button className="btn-dark" disabled={state.busy}>{state.busy && <Spinner />} Save rule</button>
        {state.ok && <span role="status" className="text-sm font-semibold text-emerald-600">Saved — new quotes use these rates.</span>}
        {state.error && <span role="alert" className="text-sm text-red-600">{state.error}</span>}
      </div>
    </form>
  );
}

function Pricing() {
  const { data, error, loading } = useResource<{ rules: Rule[] }>("/api/pricing");
  if (loading && !data) return <Loading />;
  if (!data) return <Alert>{error}</Alert>;
  return <div className="grid gap-5 lg:grid-cols-2">{data.rules.map((r) => <RuleForm key={r.service} rule={r} />)}</div>;
}

function Support() {
  const { data, error, loading, reload } = useResource<{ tickets: Ticket[] }>("/api/support");
  if (loading && !data) return <Loading />;
  if (!data) return <Alert>{error}</Alert>;
  return <TicketList tickets={data.tickets} onChange={reload} admin />;
}

export function AdminPanel() {
  const [tab, setTab] = useState<Tab>("Overview");
  return (
    <>
      <PageHeader eyebrow="Administration" title="Operations console" />
      <div role="tablist" className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`btn shrink-0 ${tab === t ? "bg-ink text-white" : "bg-white"}`}>
            {t}
          </button>
        ))}
      </div>
      {tab === "Overview" && <Overview go={setTab} />}
      {tab === "Shipments" && <Shipments />}
      {tab === "Users" && <Users />}
      {tab === "Pricing" && <Pricing />}
      {tab === "Support" && <Support />}
    </>
  );
}
