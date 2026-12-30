export const SERVICES = [
  {
    id: "same_day",
    slug: "same-day",
    name: "Same-Day Delivery",
    short: "Same-Day",
    description: "Collected and delivered within the same city before the day ends.",
    detail:
      "For urgent documents, parts and gifts that cannot wait. Same-day is available when pickup and delivery are in the same city.",
    features: ["Same-city routes", "Priority courier assignment", "Live status timeline", "Up to 20 kg"],
  },
  {
    id: "express",
    slug: "express",
    name: "Express Delivery",
    short: "Express",
    description: "Next-day priority delivery for time-sensitive parcels nationwide.",
    detail: "Express parcels skip the standard queue at our sorting centers and are loaded first on outbound routes.",
    features: ["Priority sorting", "Next-day target", "Nationwide routes", "Up to 40 kg"],
  },
  {
    id: "standard",
    slug: "standard",
    name: "Standard Shipping",
    short: "Standard",
    description: "Dependable, affordable delivery anywhere in the country in 3 days.",
    detail: "Our best value option for everyday parcels, online sales and care packages.",
    features: ["Lowest price", "3-day target", "Doorstep pickup", "Up to 70 kg"],
  },
  {
    id: "business",
    slug: "business",
    name: "Business Logistics",
    short: "Business",
    description: "Volume-friendly rates and heavier parcels for growing companies.",
    detail: "Built for retailers, wholesalers and teams that ship every week and need heavier parcel limits.",
    features: ["Heavy parcels up to 500 kg", "Lower per-kg rate", "Booking history", "Dedicated support requests"],
  },
  {
    id: "international",
    slug: "international",
    name: "International Shipping",
    short: "International",
    description: "Cross-border delivery with tracking from pickup to doorstep.",
    detail:
      "Send parcels abroad. Include the destination city and country in the delivery address. Customs duties are not included in the estimate.",
    features: ["Cross-border routes", "7-day target", "End-to-end timeline", "Up to 50 kg"],
  },
] as const;

export type ServiceId = (typeof SERVICES)[number]["id"];
export const SERVICE_IDS = SERVICES.map((s) => s.id) as [ServiceId, ...ServiceId[]];
export const serviceName = (id: string) => SERVICES.find((s) => s.id === id)?.name ?? id;

export const STATUS_FLOW = [
  "created",
  "pickup_scheduled",
  "picked_up",
  "sorting_center",
  "in_transit",
  "out_for_delivery",
  "delivered",
] as const;

export type ShipmentStatus = (typeof STATUS_FLOW)[number] | "cancelled";
export const ALL_STATUSES = [...STATUS_FLOW, "cancelled"] as [ShipmentStatus, ...ShipmentStatus[]];

export const STATUS_LABELS: Record<ShipmentStatus, string> = {
  created: "Shipment Created",
  pickup_scheduled: "Pickup Scheduled",
  picked_up: "Picked Up",
  sorting_center: "At Sorting Center",
  in_transit: "In Transit",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const CANCELLABLE: ShipmentStatus[] = ["created", "pickup_scheduled"];
export const PACKAGE_TYPES = ["Document", "Parcel", "Fragile item", "Electronics", "Clothing", "Food (non-perishable)", "Other"] as const;
export const TICKET_CATEGORIES = ["General question", "Shipment complaint", "Billing", "Business inquiry", "Account help"] as const;
export const TICKET_STATUSES = ["open", "in_progress", "resolved", "closed"] as const;

export const money = (n: number) => `$${n.toFixed(2)}`;
export const formatDate = (value: string | Date) =>
  new Date(typeof value === "string" && value.length === 10 ? `${value}T12:00:00` : value).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export const formatDateTime = (value: string | Date) =>
  new Date(value).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
