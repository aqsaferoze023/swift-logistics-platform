// End-to-end API test. Usage: BASE_URL=http://localhost:3000 node --env-file=.env scripts/api-test.mjs
// Creates test records in the connected database, so do not point it at production.
import assert from "node:assert/strict";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
let passed = 0;

async function call(path, { method = "GET", body, token, type = "application/json" } = {}) {
  const headers = {};
  if (method !== "GET") headers["Content-Type"] = type;
  if (token) headers.Authorization = `Bearer ${token}`;
  // Spread the test traffic over separate rate-limit buckets.
  headers["x-forwarded-for"] = `test-${Math.random()}`;
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, headers: res.headers, data: await res.json().catch(() => ({})) };
}

async function check(name, fn) {
  await fn();
  passed++;
  console.log("  ✓", name);
}

const stamp = Date.now();
const account = { name: "Test Sender", email: `test${stamp}@example.com`, password: "Passw0rd123" };
const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
const booking = {
  senderName: "Test Sender",
  senderPhone: "+1 555 010 1000",
  pickupAddress: "12 Oak St, Austin",
  receiverName: "Rita Receiver",
  receiverPhone: "+1 555 010 2000",
  deliveryAddress: "9 Elm Ave, Dallas",
  packageType: "Parcel",
  weightKg: 5,
  description: "Books",
  service: "express",
  pickupDate: tomorrow,
};

let user, other, admin, shipment, ticket;

await check("register returns a user and JWT cookie", async () => {
  const r = await call("/api/auth/register", { method: "POST", body: account });
  assert.equal(r.status, 201);
  assert.match(r.headers.get("set-cookie"), /swift_token=.*HttpOnly/i);
  assert.equal(r.data.user.passwordHash, undefined);
  user = r.data.token;
  other = (await call("/api/auth/register", { method: "POST", body: { ...account, email: `b${stamp}@example.com` } })).data.token;
});

await check("duplicate, weak and wrong credentials are rejected", async () => {
  assert.equal((await call("/api/auth/register", { method: "POST", body: account })).status, 409);
  assert.equal((await call("/api/auth/register", { method: "POST", body: { ...account, password: "short" } })).status, 400);
  assert.equal((await call("/api/auth/login", { method: "POST", body: { email: account.email, password: "nope" } })).status, 401);
  assert.equal((await call("/api/auth/login", { method: "POST", body: account })).status, 200);
});

await check("me, profile update and logout", async () => {
  assert.equal((await call("/api/auth/me", { token: user })).data.user.email, account.email);
  const r = await call("/api/auth/me", { method: "PATCH", token: user, body: { phone: "+1 555 010 3000" } });
  assert.equal(r.data.user.phone, "+1 555 010 3000");
  assert.equal((await call("/api/auth/logout", { method: "POST" })).status, 200);
});

await check("protected routes and non-JSON writes are refused", async () => {
  assert.equal((await call("/api/shipments")).status, 401);
  assert.equal((await call("/api/admin/users", { token: user })).status, 403);
  assert.equal((await call("/api/shipments", { method: "POST", token: user, type: "text/plain", body: booking })).status, 415);
});

await check("pricing rules and quote breakdown", async () => {
  assert.equal((await call("/api/pricing")).data.rules.length, 5);
  const { data } = await call("/api/pricing/calculate", { method: "POST", body: booking });
  assert.equal(data.quote.zone, "Intercity");
  const sum = data.quote.breakdown.reduce((s, l) => s + l.amount, 0);
  assert.ok(Math.abs(sum - data.quote.total) < 0.001);
  assert.equal((await call("/api/pricing/calculate", { method: "POST", body: { ...booking, service: "same_day" } })).status, 400);
});

await check("booking validates input and saves a shipment", async () => {
  const bad = await call("/api/shipments", { method: "POST", token: user, body: { ...booking, pickupDate: "2001-01-01", senderPhone: "x" } });
  assert.equal(bad.status, 400);
  assert.ok(bad.data.fields.pickupDate && bad.data.fields.senderPhone);
  const r = await call("/api/shipments", { method: "POST", token: user, body: booking });
  assert.equal(r.status, 201);
  shipment = r.data.shipment;
  assert.match(shipment.trackingNumber, /^SW[A-Z0-9]{10}$/);
  assert.ok(shipment.price > 0);
  assert.equal((await call("/api/shipments", { token: user })).data.shipments.length, 1);
});

await check("other users cannot read or change the shipment", async () => {
  assert.equal((await call(`/api/shipments/${shipment.id}`, { token: other })).status, 404);
  assert.equal((await call(`/api/shipments/${shipment.id}`, { method: "PATCH", token: other, body: { action: "cancel" } })).status, 404);
});

await check("public tracking masks private details", async () => {
  const anon = (await call(`/api/tracking/${shipment.trackingNumber}`)).data.tracking;
  assert.ok(!anon.receiver.phone.includes("555"));
  assert.equal(anon.receiver.address, "Dallas");
  const own = (await call(`/api/tracking/${shipment.trackingNumber}`, { token: user })).data.tracking;
  assert.equal(own.receiver.address, booking.deliveryAddress);
  assert.equal((await call("/api/tracking/SW2222222222")).status, 404);
  assert.equal((await call("/api/tracking/abc")).status, 400);
});

await check("live stream pushes the current state", async () => {
  const controller = new AbortController();
  const res = await fetch(`${BASE}/api/tracking/${shipment.trackingNumber}/stream`, { signal: controller.signal });
  const { value } = await res.body.getReader().read();
  assert.match(new TextDecoder().decode(value), /^data: \{/);
  controller.abort();
});

await check("administrator can log in, search and see statistics", async () => {
  const r = await call("/api/auth/login", { method: "POST", body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } });
  assert.equal(r.status, 200, "set ADMIN_EMAIL and ADMIN_PASSWORD");
  admin = r.data.token;
  const found = await call(`/api/admin/shipments?q=${shipment.trackingNumber}`, { token: admin });
  assert.equal(found.data.shipments.length, 1);
  assert.ok((await call("/api/admin/dashboard", { token: admin })).data.shipments >= 1);
  assert.ok((await call("/api/admin/users", { token: admin })).data.users.length >= 3);
});

await check("status moves forward only and notifies the customer", async () => {
  const path = `/api/admin/shipments/${shipment.id}/status`;
  assert.equal((await call(path, { method: "PATCH", token: user, body: { status: "delivered" } })).status, 403);
  assert.equal((await call(path, { method: "PATCH", token: admin, body: { status: "picked_up", location: "Austin" } })).status, 200);
  assert.equal((await call(path, { method: "PATCH", token: admin, body: { status: "created" } })).status, 409);
  assert.equal((await call(`/api/shipments/${shipment.id}`, { method: "PATCH", token: user, body: { action: "cancel" } })).status, 409);
  const notes = (await call("/api/notifications", { token: user })).data.notifications;
  assert.equal(notes[0].title, "Picked Up");
});

await check("eligible shipments can be edited, cancelled and deleted", async () => {
  const s = (await call("/api/shipments", { method: "POST", token: user, body: booking })).data.shipment;
  const edit = await call(`/api/shipments/${s.id}`, { method: "PATCH", token: user, body: { receiverName: "New Name" } });
  assert.equal(edit.data.shipment.receiverName, "New Name");
  assert.equal((await call(`/api/shipments/${s.id}`, { method: "PATCH", token: user, body: { price: 0 } })).status, 400);
  assert.equal((await call(`/api/shipments/${s.id}`, { method: "DELETE", token: user })).status, 409);
  assert.equal((await call(`/api/shipments/${s.id}`, { method: "PATCH", token: user, body: { action: "cancel" } })).data.shipment.status, "cancelled");
  assert.equal((await call(`/api/shipments/${s.id}`, { method: "DELETE", token: user })).status, 200);
});

await check("support ticket, admin response and status", async () => {
  const body = { name: account.name, email: account.email, category: "Shipment complaint", subject: "Late parcel", message: "Where is my parcel please?", trackingNumber: shipment.trackingNumber };
  const r = await call("/api/support", { method: "POST", token: user, body });
  assert.equal(r.status, 201);
  ticket = r.data.ticket;
  const reply = await call(`/api/support/${ticket.id}`, { method: "PATCH", token: admin, body: { message: "Checking now." } });
  assert.equal(reply.data.ticket.status, "in_progress");
  assert.equal((await call(`/api/support/${ticket.id}`, { method: "PATCH", token: user, body: { status: "closed" } })).status, 403);
  assert.equal((await call(`/api/support/${ticket.id}`, { method: "PATCH", token: other, body: { message: "hi" } })).status, 404);
  assert.equal((await call("/api/support", { token: user })).data.tickets[0].replies.length, 1);
});

await check("admin pricing update and newsletter", async () => {
  const rule = (await call("/api/pricing")).data.rules.find((r) => r.service === "standard");
  assert.equal((await call("/api/admin/pricing", { method: "PATCH", token: admin, body: rule })).status, 200);
  assert.equal((await call("/api/newsletter", { method: "POST", body: { email: account.email } })).status, 200);
  assert.equal((await call("/api/newsletter", { method: "POST", body: { email: "bad" } })).status, 400);
});

console.log(`\n${passed} checks passed.`);
