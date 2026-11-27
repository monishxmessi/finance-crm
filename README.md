# FinanceCRM

A finance / lending business CRM: customers, loans (gold, vehicle, personal, property, business, daily collection), EMI collections, collateral assets and Google Maps locations, in a soft, modern dashboard UI.

## Features (Phase 1 + 2)

- **Dashboard**: KPIs (disbursed, outstanding, collected, overdue, NPA), **EMI calendar** grid (paid / due / upcoming / partial / overdue bars), upcoming dues, new customers with KYC progress, quick assistant
- **Customers**: profile, photo, KYC (Aadhaar/PAN), risk, guarantor, **Google Maps location** (GPS, pasted Maps link, or lat/lng), call / WhatsApp / navigate, CSV export
- **Loans**: all loan types, flat or reducing interest, daily/weekly/monthly schedules, live EMI calculator, LTV check, approval, close/foreclose, repayment schedule
- **Collections**: to-collect today, overdue aging, next 7 days, WhatsApp reminders, Google Maps multi-stop **route** for field agents, GPS-tagged payments
- **Receipts**: printable / PDF receipt with amount in words, WhatsApp share
- **Assets**: gold (weight/purity, auto valuation), vehicles (reg no, insurance expiry alerts), property (survey no + location); pledged / released / seized / auctioned
- **Locations**: every customer, guarantor and property in one place; open in Google Maps, navigate, copy, share
- **Reports**: collections, disbursements, interest earned, overdue aging, portfolio by type, day-book export
- **Settings**: business profile for receipts, backup / restore JSON, demo data, start fresh

Google Maps works **without an API key**: locations are saved as coordinates/links and open in the Google Maps app.

## Data

Data is currently stored in the browser (localStorage) on each device. Use **Settings → Download backup** regularly. A cloud database (Supabase) with staff logins is planned for a later phase. The store's API (`src/lib/store.tsx`) is designed so that swap doesn't change the pages.

## Deploy

Cloudflare deployment files are included: see [DEPLOY.md](DEPLOY.md) (`npm run deploy`).

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

Tech: Next.js 15 · React 19 · TypeScript · Tailwind CSS v4 · lucide-react.
