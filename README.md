# Business OS

Universal business management platform for retail, restaurants, warehouses, manufacturing, service businesses, and other industries. Industry setup enables modules; administrators can change them later.

## What you can do

- Create and rename companies or stores, then switch the active company
- Add, update, restock, search, and delete unused products, including low-stock alerts
- Keep customer records, open a customer history, and search by name or contact
- Record a sale that decrements inventory and creates an unpaid invoice due in 14 days
- Open, print, search, and mark invoices paid or unpaid, including overdue invoices
- See sales today, low stock, unpaid invoices, and recent sales on the dashboard
- Review sales totals, collections, top products, and overdue invoices on Reports

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). With no environment variables, the app stores data in `.pglite/` and seeds a demo company, **Northwind Market**.

Sign in with a demo account, or create a new business from `/setup`.

- Northwind Market: `owner@northwind.local` / `northwind-demo`
- Cedar & Co. Furniture test business: `owner@cedarandco.test` / `cedar-demo`

The sign-in page also has one-click buttons for both businesses.

This version records real sales, payments, stock movements, purchase receipts, expenses, time clock entries, and work orders. It is a working foundation, not every enterprise feature in a full ERP. Camera barcode scanning, PDF email delivery, and hosted Supabase Auth still need a dedicated backend project.

## Persistence modes

The app picks a backend in this order:

1. `DATABASE_URL` — Postgres, including a Supabase connection string. Schema in `migrations/` is applied on first query.
2. `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` — Supabase Data API from the server. Apply `supabase/migrations/20261220231000_store_ops.sql` first.
3. Otherwise — local PGlite with demo seed data.

Never put `SUPABASE_SERVICE_ROLE_KEY` in a `NEXT_PUBLIC_` variable.

## Supabase setup

No Supabase project in this account is meant for this app, so none was created or modified.

When you have a dedicated project:

1. In the Supabase SQL editor, run `supabase/migrations/20261220231000_store_ops.sql`, then `supabase/migrations/20261221010000_invoice_due_dates.sql`.
2. Copy the project URL and service role key from Project Settings → API.
3. Set these environment variables locally or in Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (server only)
   - optionally `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for later browser auth
4. Or skip the Data API and set `DATABASE_URL` to the project's Postgres connection string instead.

Auth is not wired in this version. Access control is server-side. Row Level Security is enabled, and `anon` / `authenticated` table grants are revoked until member-based policies are added.

## Vercel setup

This repo is a Next.js app and can be imported as a Vercel project. Do not deploy until you choose to.

Required Vercel settings when you connect a real backend:

- Framework: Next.js
- Environment variables: the same Supabase or `DATABASE_URL` values as above, for Production and Preview
- Build command: `npm run build`
- Output: default Next.js

Without those variables, a Vercel deployment would use in-memory demo data and would not keep records.

## Scripts

- `npm run dev` — local development
- `npm run build` — production build
- `npm run start` — serve the production build
- `npm run lint` — ESLint
