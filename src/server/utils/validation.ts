import { z } from "zod";
import { PACKAGE_TYPES, SERVICE_IDS, TICKET_CATEGORIES } from "@/lib/constants";

const text = (label: string, min = 2, max = 120) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, min <= 1 ? `${label} is required` : `${label} must be at least ${min} characters`)
    .max(max, `${label} is too long`);

const email = z.string().trim().toLowerCase().email("Enter a valid email address").max(200);
const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9\s\-().]{7,20}$/, "Enter a valid phone number");
const password = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Password is too long")
  .regex(/(?=.*[A-Za-z])(?=.*\d)/, "Include at least one letter and one number");

export const registerSchema = z.object({ name: text("Name"), email, password });
export const loginSchema = z.object({ email, password: z.string().min(1, "Password is required").max(72) });

export const profileSchema = z
  .object({
    name: text("Name"),
    phone: z.union([phone, z.literal("")]),
    address: z.string().trim().max(200),
    company: z.string().trim().max(120),
    emailUpdates: z.boolean(),
    currentPassword: z.string().max(72).optional(),
    newPassword: z.union([password, z.literal("")]).optional(),
  })
  .partial();

const weight = z.coerce.number({ error: "Enter the weight in kg" }).positive("Weight must be above 0").max(1000, "Weight is too high");

export const quoteSchema = z.object({
  pickupAddress: text("Pickup location", 3, 200),
  deliveryAddress: text("Delivery location", 3, 200),
  weightKg: weight,
  service: z.enum(SERVICE_IDS, { error: "Choose a delivery speed" }),
});

const today = () => new Date(Date.now() - 86_400_000).toISOString().slice(0, 10); // tolerate timezones behind UTC

export const shipmentSchema = quoteSchema.extend({
  senderName: text("Sender name"),
  senderPhone: phone,
  receiverName: text("Receiver name"),
  receiverPhone: phone,
  packageType: z.enum(PACKAGE_TYPES, { error: "Choose a package type" }),
  description: text("Package description", 3, 500),
  pickupDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a pickup date")
    .refine((d) => !Number.isNaN(Date.parse(d)), "Choose a valid date")
    .refine((d) => d >= today(), "Pickup date cannot be in the past")
    .refine((d) => Date.parse(d) < Date.now() + 90 * 86_400_000, "Choose a date within 90 days"),
});

export const shipmentPatchSchema = z.union([
  z.object({ action: z.literal("cancel") }),
  shipmentSchema
    .pick({ senderName: true, senderPhone: true, receiverName: true, receiverPhone: true, description: true })
    .partial()
    .strict(),
]);

export const supportSchema = z.object({
  name: text("Name"),
  email,
  category: z.enum(TICKET_CATEGORIES, { error: "Choose a topic" }),
  subject: text("Subject", 3, 140),
  message: text("Message", 10, 2000),
  trackingNumber: z.string().trim().max(30).optional(),
});
