import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const createdAt = timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
const updatedAt = timestamp("updated_at", { withTimezone: true })
  .defaultNow()
  .notNull()
  .$onUpdate(() => new Date());
const money = (name: string) => numeric(name, { precision: 10, scale: 2, mode: "number" });

export const roleEnum = pgEnum("user_role", ["user", "admin"]);
export const statusEnum = pgEnum("shipment_status", [
  "created",
  "pickup_scheduled",
  "picked_up",
  "sorting_center",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "cancelled",
]);
export const serviceEnum = pgEnum("service_type", [
  "same_day",
  "express",
  "standard",
  "business",
  "international",
]);
export const ticketStatusEnum = pgEnum("ticket_status", ["open", "in_progress", "resolved", "closed"]);

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    phone: text("phone").notNull().default(""),
    address: text("address").notNull().default(""),
    company: text("company").notNull().default(""),
    emailUpdates: boolean("email_updates").notNull().default(true),
    role: roleEnum("role").notNull().default("user"),
    createdAt,
    updatedAt,
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)],
);

export const shipments = pgTable(
  "shipments",
  {
    id: serial("id").primaryKey(),
    trackingNumber: text("tracking_number").notNull(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    senderName: text("sender_name").notNull(),
    senderPhone: text("sender_phone").notNull(),
    pickupAddress: text("pickup_address").notNull(),
    receiverName: text("receiver_name").notNull(),
    receiverPhone: text("receiver_phone").notNull(),
    deliveryAddress: text("delivery_address").notNull(),
    packageType: text("package_type").notNull(),
    weightKg: money("weight_kg").notNull(),
    description: text("description").notNull(),
    service: serviceEnum("service").notNull(),
    pickupDate: text("pickup_date").notNull(),
    estimatedDelivery: text("estimated_delivery").notNull(),
    price: money("price").notNull(),
    priceBreakdown: jsonb("price_breakdown").$type<{ label: string; amount: number }[]>().notNull(),
    status: statusEnum("status").notNull().default("created"),
    createdAt,
    updatedAt,
  },
  (t) => [uniqueIndex("shipments_tracking_idx").on(t.trackingNumber), index("shipments_user_idx").on(t.userId)],
);

export const trackingEvents = pgTable(
  "tracking_events",
  {
    id: serial("id").primaryKey(),
    shipmentId: integer("shipment_id")
      .notNull()
      .references(() => shipments.id, { onDelete: "cascade" }),
    status: statusEnum("status").notNull(),
    location: text("location").notNull().default(""),
    note: text("note").notNull().default(""),
    createdAt,
    updatedAt,
  },
  (t) => [index("tracking_shipment_idx").on(t.shipmentId)],
);

export const pricingRules = pgTable("pricing_rules", {
  service: serviceEnum("service").primaryKey(),
  label: text("label").notNull(),
  baseFee: money("base_fee").notNull(),
  perKg: money("per_kg").notNull(),
  includedKg: money("included_kg").notNull(),
  intercityFee: money("intercity_fee").notNull(),
  fuelPercent: money("fuel_percent").notNull(),
  taxPercent: money("tax_percent").notNull(),
  maxKg: money("max_kg").notNull(),
  etaDays: integer("eta_days").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt,
  updatedAt,
});

export const supportTickets = pgTable("support_tickets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  shipmentId: integer("shipment_id").references(() => shipments.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  category: text("category").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: ticketStatusEnum("status").notNull().default("open"),
  replies: jsonb("replies")
    .$type<{ author: string; role: "user" | "admin"; message: string; at: string }[]>()
    .notNull()
    .default([]),
  createdAt,
  updatedAt,
});

export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body").notNull(),
    href: text("href").notNull().default("/dashboard"),
    read: boolean("read").notNull().default(false),
    createdAt,
    updatedAt,
  },
  (t) => [index("notifications_user_idx").on(t.userId)],
);

export const newsletterSubscribers = pgTable(
  "newsletter_subscribers",
  { id: serial("id").primaryKey(), email: text("email").notNull(), createdAt },
  (t) => [uniqueIndex("newsletter_email_idx").on(t.email)],
);

export const usersRelations = relations(users, ({ many }) => ({
  shipments: many(shipments),
  notifications: many(notifications),
  tickets: many(supportTickets),
}));
export const shipmentsRelations = relations(shipments, ({ one, many }) => ({
  user: one(users, { fields: [shipments.userId], references: [users.id] }),
  events: many(trackingEvents),
}));
export const trackingRelations = relations(trackingEvents, ({ one }) => ({
  shipment: one(shipments, { fields: [trackingEvents.shipmentId], references: [shipments.id] }),
}));

export type User = typeof users.$inferSelect;
export type Shipment = typeof shipments.$inferSelect;
export type TrackingEvent = typeof trackingEvents.$inferSelect;
export type PricingRule = typeof pricingRules.$inferSelect;
export type SupportTicket = typeof supportTickets.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
