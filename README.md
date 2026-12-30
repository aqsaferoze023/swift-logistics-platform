# Swift — delivery and logistics platform

## Stack

Next.js (App Router) + React, Tailwind CSS, Three.js (React Three Fiber), Framer Motion, GSAP, Lucide, PostgreSQL with Drizzle ORM, JWT (jose) and bcrypt.

The original brief asked for MERN. This project runs on a Next.js + PostgreSQL environment, so:

| Brief | Here |
|---|---|
| Vite + React Router | Next.js App Router |
| Express | Next.js route handlers (same REST paths) |
| MongoDB + Mongoose | PostgreSQL + Drizzle |
| Socket.IO | Server-Sent Events |

## Structure

```
src/
  app/            pages and REST API (app/api)
  components/     UI, home sections, scene (3D), booking, tracking, dashboard, admin, support
  layouts/        Navbar, Footer
  context/ hooks/ services/   auth state, data loading, API client
  server/         middleware (auth, errors), services (pricing, shipments), validation
  db/             schema (models) and connection
scripts/api-test.mjs
```

## Installation and setup

Requires Node 20.9+ and PostgreSQL 14+.

```bash
npm install
createdb app_db                 # or use any hosted PostgreSQL
cp .env.example .env            # fill in the values
npx drizzle-kit push            # creates the tables
```

`drizzle.config.json` holds the URL used by `drizzle-kit`; change it if your database differs.

## Run

The frontend and backend are one application.

```bash
npm run dev                     # development, http://localhost:3000
npm run build && npm run start  # production
```

## Environment variables

See `.env.example`. `DATABASE_URL` and `JWT_SECRET` are required. `ADMIN_EMAIL` / `ADMIN_PASSWORD` create the administrator; log in with them to reach `/admin`. Changing `ADMIN_PASSWORD` later does not update an existing account (use Profile settings).

## Data models

`users`, `shipments`, `tracking_events` (Tracking), `pricing_rules` (Pricing), `support_tickets`, `notifications`, `newsletter_subscribers`. All are in `src/db/schema.ts`.

## API

JSON in and out. Writes must send `Content-Type: application/json`. Authentication is the httpOnly `swift_token` cookie, or `Authorization: Bearer <token>` using the token returned by register/login. Errors: `{ "error": string, "fields"?: { name: message } }`.

| Method and path | Access | Purpose |
|---|---|---|
| POST `/api/auth/register` | public | `{name,email,password}` |
| POST `/api/auth/login` | public | `{email,password}` |
| POST `/api/auth/logout` | public | clear the cookie |
| GET, PATCH `/api/auth/me` | user (GET returns null if signed out) | profile and password |
| GET, POST `/api/shipments` | user | list own / book |
| GET, PATCH, DELETE `/api/shipments/:id` | owner or admin | view; edit contacts or `{action:"cancel"}`; delete if cancelled |
| GET `/api/tracking/:trackingNumber` | public (masked) | tracking data |
| GET `/api/tracking/:trackingNumber/stream` | public (masked) | live updates (SSE) |
| GET `/api/pricing` | public | rules |
| POST `/api/pricing/calculate` | public | `{pickupAddress,deliveryAddress,weightKg,service}` |
| POST `/api/support` | public | `{name,email,category,subject,message,trackingNumber?}` |
| GET `/api/support` | user | own tickets (admin: all) |
| PATCH `/api/support/:id` | owner or admin | `{message?}`; admin `{status?}` |
| GET, PATCH `/api/notifications` | user | list / mark read |
| POST `/api/newsletter` | public | `{email}` |
| GET `/api/locations?q=` | public | autocomplete proxy |
| GET `/api/admin/dashboard`, `/api/admin/shipments?q=&status=`, `/api/admin/users` | admin | statistics, search, users |
| PATCH `/api/admin/shipments/:id/status` | admin | `{status,note?,location?}` |
| PATCH `/api/admin/pricing` | admin | update one rule |

Services: `same_day`, `express`, `standard`, `business`, `international`.
Statuses (forward only): `created → pickup_scheduled → picked_up → sorting_center → in_transit → out_for_delivery → delivered`; `cancelled` only before pickup.

## Testing

Start the app, then:

```bash
BASE_URL=http://localhost:3000 node --env-file=.env scripts/api-test.mjs
npm run typecheck
```

The script writes test records, so use a development database.

Manual check: enter two locations on the home page, register, book, copy the tracking number, open `/track`, then change the status from `/admin` in another browser. The tracking page updates within a few seconds.

## Deployment

1. Create a PostgreSQL database and set the environment variables on the host.
2. Run `npx drizzle-kit push` against it (update `drizzle.config.json` or pass `--url`).
3. Build with `npm run build`, start with `npm run start` (any Node host or container). `GET /api/health` is the health check.
4. Serve over HTTPS. The session cookie becomes `Secure` when `x-forwarded-proto` is `https`.

On serverless hosts the tracking stream is cut at the function time limit; the browser reconnects automatically.

## Before a real launch

- Replace the sample testimonials and the headline statistics (1M+, 99%) with verified figures.
- Not integrated: online payments, email/SMS delivery, password reset.
- Pricing zones compare the city (last comma-separated part of each address); distance is not measured. The default rates are illustrative and editable in `/admin`.
- Rate limiting is in memory and keyed on `x-forwarded-for`; put a trusted proxy or shared limiter in front in production.
