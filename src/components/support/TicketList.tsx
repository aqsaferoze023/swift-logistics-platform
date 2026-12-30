"use client";

import { useState, type FormEvent } from "react";
import { Alert, Empty, Spinner } from "@/components/ui";
import { formatDateTime, TICKET_STATUSES } from "@/lib/constants";
import { api } from "@/services/api";

export type Ticket = {
  id: number;
  name: string;
  email: string;
  category: string;
  subject: string;
  message: string;
  status: (typeof TICKET_STATUSES)[number];
  replies: { author: string; role: "user" | "admin"; message: string; at: string }[];
  createdAt: string;
};

const label = (s: string) => s.replace("_", " ").replace(/^./, (c) => c.toUpperCase());

function TicketCard({ ticket, admin, onChange }: { ticket: Ticket; admin: boolean; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const patch = async (body: { message?: string; status?: string }) => {
    setBusy(true);
    setError("");
    try {
      await api(`/api/support/${ticket.id}`, { method: "PATCH", body });
      setReply("");
      onChange();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!reply.trim()) return setError("Write a reply first.");
    void patch({ message: reply });
  };

  return (
    <li className="rounded-3xl bg-white p-5 shadow-soft">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full flex-wrap items-center justify-between gap-3 text-left">
        <span className="min-w-0">
          <span className="block font-bold">#{ticket.id} · {ticket.subject}</span>
          <span className="text-xs text-muted">
            {ticket.category} · {formatDateTime(ticket.createdAt)}
            {admin && ` · ${ticket.name} <${ticket.email}>`}
          </span>
        </span>
        <span className="flex items-center gap-3 text-xs font-semibold">
          <span className={`rounded-full px-3 py-1 ${ticket.status === "resolved" || ticket.status === "closed" ? "bg-emerald-50 text-emerald-700" : "bg-swift/10 text-swift-dark"}`}>{label(ticket.status)}</span>
          {open ? "Hide" : "View"}
        </span>
      </button>
      {open && (
        <div className="animate-rise mt-4 space-y-3 border-t border-black/5 pt-4">
          <p className="whitespace-pre-wrap rounded-2xl bg-mist p-4 text-sm">{ticket.message}</p>
          {ticket.replies.map((r) => (
            <div key={r.at} className={`rounded-2xl p-4 text-sm ${r.role === "admin" ? "ml-4 bg-swift/10" : "mr-4 bg-mist"}`}>
              <p className="text-xs font-bold">{r.author} · <span className="font-normal text-muted">{formatDateTime(r.at)}</span></p>
              <p className="mt-1 whitespace-pre-wrap">{r.message}</p>
            </div>
          ))}
          {admin && (
            <label className="flex items-center gap-3 text-sm font-semibold">
              Status
              <select className="input !w-auto !py-2" value={ticket.status} disabled={busy} onChange={(e) => patch({ status: e.target.value })}>
                {TICKET_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
              </select>
            </label>
          )}
          {(admin || ticket.status !== "closed") && (
            <form onSubmit={submit} className="flex gap-2">
              <input className="input" value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Write a reply…" aria-label="Reply" maxLength={2000} />
              <button className="btn-dark" disabled={busy}>{busy && <Spinner />} Reply</button>
            </form>
          )}
          {error && <Alert>{error}</Alert>}
        </div>
      )}
    </li>
  );
}

export function TicketList({ tickets, admin, onChange }: { tickets: Ticket[]; admin: boolean; onChange: () => void }) {
  if (!tickets.length) return <Empty title="No support requests yet">{admin ? "New requests will appear here." : "Use the form above and we'll keep the conversation here."}</Empty>;
  return (
    <ul className="space-y-3">
      {tickets.map((t) => <TicketCard key={t.id} ticket={t} admin={admin} onChange={onChange} />)}
    </ul>
  );
}
