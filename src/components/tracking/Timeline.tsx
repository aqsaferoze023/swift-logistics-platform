"use client";

import { motion } from "framer-motion";
import { CalendarCheck, Check, ClipboardList, Home, PackageOpen, Route, Truck, Warehouse, X } from "lucide-react";
import { formatDateTime, STATUS_FLOW, STATUS_LABELS, type ShipmentStatus } from "@/lib/constants";

const ICONS = [ClipboardList, CalendarCheck, PackageOpen, Warehouse, Route, Truck, Home];

export type HistoryItem = { status: ShipmentStatus; note: string; location: string; at: string };

export function Timeline({ status, history }: { status: ShipmentStatus; history: HistoryItem[] }) {
  const cancelled = status === "cancelled";
  const reached = cancelled ? -1 : STATUS_FLOW.indexOf(status as (typeof STATUS_FLOW)[number]);

  return (
    <div>
      {cancelled ? (
        <div className="flex items-center gap-3 rounded-2xl bg-mist px-4 py-3 text-sm font-semibold">
          <X className="h-5 w-5 text-red-500" /> This shipment was cancelled.
        </div>
      ) : (
        <ol className="flex flex-col gap-0 md:flex-row" aria-label="Delivery progress">
          {STATUS_FLOW.map((s, i) => {
            const Icon = i < reached ? Check : ICONS[i];
            const done = i <= reached;
            return (
              <li key={s} aria-current={i === reached ? "step" : undefined} className="relative flex flex-1 items-center gap-3 pb-5 last:pb-0 md:flex-col md:pb-0 md:text-center">
                {i < STATUS_FLOW.length - 1 && (
                  <span className={`absolute left-5 top-10 h-[calc(100%-2.5rem)] w-0.5 md:left-1/2 md:top-5 md:h-0.5 md:w-full ${i < reached ? "bg-swift" : "bg-black/10"}`} />
                )}
                <motion.span
                  key={`${s}-${done}`}
                  initial={{ scale: 0.6 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: i * 0.07 }}
                  className={`relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full ${done ? "bg-swift text-white" : "bg-mist text-muted"} ${i === reached ? "ring-4 ring-swift/25" : ""}`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </motion.span>
                <span className={`text-xs font-semibold md:px-1 ${done ? "text-ink" : "text-muted"}`}>{STATUS_LABELS[s]}</span>
              </li>
            );
          })}
        </ol>
      )}

      <h3 className="mb-3 mt-8 font-bold">Shipment history</h3>
      <ul className="space-y-3">
        {[...history].reverse().map((h, i) => (
          <li key={`${h.status}-${h.at}`} className="flex gap-4 rounded-2xl bg-cream/70 px-4 py-3">
            <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${i === 0 ? "bg-swift" : "bg-black/20"}`} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap justify-between gap-2">
                <p className="text-sm font-bold">{STATUS_LABELS[h.status]}</p>
                <time className="text-xs text-muted" dateTime={h.at}>{formatDateTime(h.at)}</time>
              </div>
              <p className="text-sm text-muted">{[h.note, h.location].filter(Boolean).join(" · ")}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
