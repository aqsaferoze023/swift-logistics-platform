import { randomInt } from "node:crypto";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications, shipments, trackingEvents, type Shipment, type User } from "@/db/schema";
import { CANCELLABLE, STATUS_FLOW, STATUS_LABELS, type ShipmentStatus } from "@/lib/constants";
import { ApiError } from "../middleware/api";
import { addBusinessDays, calculatePrice } from "./pricing";
import type { z } from "zod";
import type { shipmentSchema } from "../utils/validation";

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const trackingNumber = () => "SW" + Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

export async function createShipment(user: User, data: z.infer<typeof shipmentSchema>) {
  const quote = await calculatePrice(data);
  return db.transaction(async (tx) => {
    const [shipment] = await tx
      .insert(shipments)
      .values({
        ...data,
        userId: user.id,
        trackingNumber: trackingNumber(),
        price: quote.total,
        priceBreakdown: quote.breakdown,
        estimatedDelivery: addBusinessDays(data.pickupDate, quote.etaDays),
      })
      .returning();
    await tx.insert(trackingEvents).values({
      shipmentId: shipment.id,
      status: "created",
      location: data.pickupAddress,
      note: "Booking received. We'll confirm the pickup shortly.",
    });
    await tx.insert(notifications).values({
      userId: user.id,
      title: "Shipment booked",
      body: `${shipment.trackingNumber} to ${data.receiverName} has been created.`,
      href: `/dashboard/shipments/${shipment.id}`,
    });
    return shipment;
  });
}

export const getEvents = (shipmentId: number) =>
  db.select().from(trackingEvents).where(eq(trackingEvents.shipmentId, shipmentId)).orderBy(asc(trackingEvents.id));

/** Returns the shipment if the user owns it (admins can see everything). */
export async function getOwnedShipment(id: number, user: User) {
  const [shipment] = await db.select().from(shipments).where(eq(shipments.id, id)).limit(1);
  if (!shipment || (shipment.userId !== user.id && user.role !== "admin")) throw new ApiError(404, "Shipment not found.");
  return shipment;
}

export async function setStatus(shipment: Shipment, status: ShipmentStatus, note: string, location: string) {
  const current = shipment.status;
  if (current === "delivered" || current === "cancelled") {
    throw new ApiError(409, `A ${STATUS_LABELS[current].toLowerCase()} shipment can no longer change.`);
  }
  if (status === "cancelled") {
    if (!CANCELLABLE.includes(current)) throw new ApiError(409, "This shipment has already been picked up and can't be cancelled.");
  } else if (STATUS_FLOW.indexOf(status) <= STATUS_FLOW.indexOf(current as (typeof STATUS_FLOW)[number])) {
    throw new ApiError(409, "Status can only move forward.", { status: "Choose a later stage" });
  }
  return db.transaction(async (tx) => {
    const [updated] = await tx.update(shipments).set({ status }).where(eq(shipments.id, shipment.id)).returning();
    await tx.insert(trackingEvents).values({ shipmentId: shipment.id, status, note, location });
    await tx.insert(notifications).values({
      userId: shipment.userId,
      title: STATUS_LABELS[status],
      body: `${shipment.trackingNumber}: ${note || STATUS_LABELS[status]}`,
      href: `/dashboard/shipments/${shipment.id}`,
    });
    return updated;
  });
}

const maskPhone = (p: string) => `••• ••${p.replace(/\D/g, "").slice(-2)}`;
const area = (a: string) => a.split(",").slice(1).join(",").trim() || "Address on file";

/** Public tracking payload. Phone numbers and street addresses are masked unless the viewer owns the shipment. */
export async function trackingPayload(shipment: Shipment, viewer: User | null) {
  const full = !!viewer && (viewer.id === shipment.userId || viewer.role === "admin");
  const events = await getEvents(shipment.id);
  return {
    trackingNumber: shipment.trackingNumber,
    shipmentId: full ? shipment.id : null,
    status: shipment.status,
    service: shipment.service,
    packageType: shipment.packageType,
    weightKg: shipment.weightKg,
    estimatedDelivery: shipment.estimatedDelivery,
    sender: {
      name: shipment.senderName,
      phone: full ? shipment.senderPhone : maskPhone(shipment.senderPhone),
      address: full ? shipment.pickupAddress : area(shipment.pickupAddress),
    },
    receiver: {
      name: shipment.receiverName,
      phone: full ? shipment.receiverPhone : maskPhone(shipment.receiverPhone),
      address: full ? shipment.deliveryAddress : area(shipment.deliveryAddress),
    },
    history: events.map((e) => ({
      status: e.status,
      note: e.note,
      location: full ? e.location : area(e.location),
      at: e.createdAt.toISOString(),
    })),
  };
}
