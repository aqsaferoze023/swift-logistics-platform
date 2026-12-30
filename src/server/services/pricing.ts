import { asc } from "drizzle-orm";
import { db } from "@/db";
import { pricingRules, type PricingRule } from "@/db/schema";
import { SERVICE_IDS, serviceName, type ServiceId } from "@/lib/constants";
import { ApiError } from "../middleware/api";

type Seed = Omit<PricingRule, "createdAt" | "updatedAt" | "active" | "label">;

const DEFAULTS: Seed[] = [
  { service: "same_day", baseFee: 12, perKg: 1.5, includedKg: 2, intercityFee: 0, fuelPercent: 6, taxPercent: 5, maxKg: 20, etaDays: 0 },
  { service: "express", baseFee: 9, perKg: 1.2, includedKg: 2, intercityFee: 6, fuelPercent: 6, taxPercent: 5, maxKg: 40, etaDays: 1 },
  { service: "standard", baseFee: 5, perKg: 0.8, includedKg: 2, intercityFee: 4, fuelPercent: 5, taxPercent: 5, maxKg: 70, etaDays: 3 },
  { service: "business", baseFee: 18, perKg: 0.55, includedKg: 10, intercityFee: 8, fuelPercent: 5, taxPercent: 5, maxKg: 500, etaDays: 2 },
  { service: "international", baseFee: 32, perKg: 6.5, includedKg: 1, intercityFee: 0, fuelPercent: 9, taxPercent: 0, maxKg: 50, etaDays: 7 },
];

export async function getRules() {
  let rows = await db.select().from(pricingRules).orderBy(asc(pricingRules.etaDays));
  if (rows.length < SERVICE_IDS.length) {
    await db
      .insert(pricingRules)
      .values(DEFAULTS.map((d) => ({ ...d, label: serviceName(d.service) })))
      .onConflictDoNothing();
    rows = await db.select().from(pricingRules).orderBy(asc(pricingRules.etaDays));
  }
  return rows;
}

const cityOf = (address: string) => {
  const parts = address
    .toLowerCase()
    .split(",")
    .map((p) => p.replace(/\d+/g, "").trim())
    .filter(Boolean);
  return parts.at(-1) ?? address.toLowerCase().trim();
};

/**
 * Zone estimate from the address text: the last comma-separated part is treated as the city.
 * No mapping provider is used, so distance is not measured.
 */
export const isSameCity = (from: string, to: string) => cityOf(from) === cityOf(to);

export function addBusinessDays(start: string, days: number) {
  const date = new Date(`${start}T12:00:00Z`);
  let left = days;
  while (left > 0) {
    date.setUTCDate(date.getUTCDate() + 1);
    if (date.getUTCDay() !== 0) left--; // no Sunday delivery
  }
  return date.toISOString().slice(0, 10);
}

const round = (n: number) => Math.round(n * 100) / 100;

export async function calculatePrice(input: {
  pickupAddress: string;
  deliveryAddress: string;
  weightKg: number;
  service: ServiceId;
}) {
  const rule = (await getRules()).find((r) => r.service === input.service);
  if (!rule || !rule.active) throw new ApiError(400, "This delivery speed is currently unavailable.", { service: "Currently unavailable" });
  if (input.weightKg > rule.maxKg) {
    throw new ApiError(400, `${rule.label} supports up to ${rule.maxKg} kg.`, { weightKg: `Maximum ${rule.maxKg} kg for this service` });
  }
  const local = isSameCity(input.pickupAddress, input.deliveryAddress);
  if (input.service === "same_day" && !local) {
    throw new ApiError(400, "Same-Day is only available within one city. End both addresses with the same city, e.g. “12 Oak St, Austin”.", {
      service: "Same city only",
    });
  }
  const extraKg = Math.max(0, input.weightKg - rule.includedKg);
  const breakdown = [{ label: `Base fare (first ${rule.includedKg} kg)`, amount: round(rule.baseFee) }];
  if (extraKg > 0) breakdown.push({ label: `Extra weight (${round(extraKg)} kg × $${rule.perKg.toFixed(2)})`, amount: round(extraKg * rule.perKg) });
  if (!local && rule.intercityFee > 0) breakdown.push({ label: "Intercity transfer", amount: round(rule.intercityFee) });
  const transport = breakdown.reduce((s, l) => s + l.amount, 0);
  if (rule.fuelPercent > 0) breakdown.push({ label: `Fuel surcharge (${rule.fuelPercent}%)`, amount: round((transport * rule.fuelPercent) / 100) });
  const subtotal = breakdown.reduce((s, l) => s + l.amount, 0);
  if (rule.taxPercent > 0) breakdown.push({ label: `Tax (${rule.taxPercent}%)`, amount: round((subtotal * rule.taxPercent) / 100) });
  return {
    service: rule.service,
    serviceLabel: rule.label,
    zone: input.service === "international" ? "International" : local ? "Local" : "Intercity",
    etaDays: rule.etaDays,
    breakdown,
    total: round(breakdown.reduce((s, l) => s + l.amount, 0)),
    currency: "USD",
  };
}
