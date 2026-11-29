# ReclaimOS — AI Operating System for Scrap & Recycling Dealers

ReclaimOS is a mobile-first web app that helps informal scrap/recycling dealers (kabadiwalas, scrap yards, small aggregators) **grade, price, log, and sell** their scrap using AI — replacing guesswork and paper ledgers with a digital workflow.

> "Dealers lose 20–30% of income to guesswork grading and paper ledgers. Scan, grade, log and sell smarter."

## What it does

| Page | Purpose |
|---|---|
| **Dashboard** (`/`) | At-a-glance KPIs: current stock weight & value, today's intake, CO₂ diverted; stock-by-material breakdown and a 7-day intake chart; recent ledger activity. |
| **Scan** (`/scan`) | Take or upload a photo of a scrap batch (or try a bundled sample). The photo is sent to an AI vision model, which returns the material category, quality grade, confidence score, a sorting tip to raise resale value, an estimated ₹/kg rate, and CO₂ savings. Enter the actual weight to see payout value and log the batch straight to inventory. |
| **Inventory & Ledger** (`/inventory`) | Full searchable/filterable ledger of every logged batch (material, grade, status, source). Add manual entries, mark batches sold, delete entries, and see running totals for recovered value, sold value, diverted weight, and CO₂ offset. |
| **Buyer Match & Lot Bundler** (`/buyers`) | Groups in-stock inventory into per-material "lots," matches each lot against a directory of verified buyers (adjusting price for blended grade quality and checking minimum lot sizes), and surfaces the single best deal across all lots. Generates a WhatsApp-ready deal quote (copy or send directly) and can mark a lot as sold once a deal closes. |

## How the AI scanning works

- `POST /api/analyze-scrap` accepts a base64 image (or a built-in sample id).
- If an `OPENROUTER_API_KEY` env var is set, it calls **OpenRouter** (default model `openai/gpt-4o-mini`, overridable via `OPENROUTER_MODEL`) with a strict JSON schema (material category, grade, confidence, contamination notes, rate, CO₂) and sanity-clamps the returned price to ±50% of a reference rate table so the model can't return an unrealistic number.
- If no API key is configured, or the OpenRouter call fails for any reason, it falls back to a **deterministic "demo mode"** result (hashed from the image bytes, or a fixed value for bundled samples) so the app is always fully demoable offline / without API credits.
- Reference Grade-A market rates (₹/kg) and CO₂-offset factors per material live in `src/lib/materials.ts`, with Grade B/C priced at 85%/65% of Grade A.

## Data model

Materials: Copper Wire, PET Plastic, Aluminum, Cardboard, E-Waste, Ferrous Metal.
Grades: Grade A – Clean, Grade B – Mixed, Grade C – Contaminated.

Everything the user logs (`InventoryItem`) and a seeded directory of 8 verified buyers (`Buyer`, with per-material Grade-A prices, minimum lot size, distance, rating) are defined in `src/lib/types.ts` / `src/lib/seed.ts`.

## State & persistence

- All inventory/ledger state is managed client-side via a React Context store (`src/lib/store.tsx`) and persisted to **`localStorage`** (keys `reclaimos.inventory.v1`, `reclaimos.currency.v1`) — no login, no backend database required for the core experience.
- On first load (empty storage) it seeds 16 realistic sample batches spanning the last week.
- A "Reset to sample data" action restores the demo dataset at any time.
- Currency can be toggled between INR and USD throughout the app (fixed conversion rate).

## Tech stack

- **Next.js 16** (App Router) + React 19 + TypeScript
- **Tailwind CSS v4** for styling, `lucide-react` for icons
- API route (`/api/analyze-scrap`) calls an OpenRouter vision model (default **`openai/gpt-4o-mini`**)
- **Drizzle ORM + PostgreSQL** are wired up (`src/db`, `drizzle.config.json`, `/api/health`) but not yet used by any page — the app currently runs fully on localStorage; Postgres is scaffolded for a future move to durable, multi-device/multi-user storage.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variable | Required? | Purpose |
|---|---|---|
| `OPENROUTER_API_KEY` | Optional | Enables live AI vision grading via [OpenRouter](https://openrouter.ai/). Without it, the Scan page runs in demo mode with realistic canned results. |
| `OPENROUTER_MODEL` | Optional | Overrides the default vision model (`openai/gpt-4o-mini`) — e.g. try `google/gemini-2.5-flash` or `qwen/qwen2.5-vl-72b-instruct`. |
| `DATABASE_URL` | Only if using `src/db` / `/api/health` | PostgreSQL connection string for Drizzle ORM (not required for the core app flows today). |

### Known gaps in this snapshot

- No `.env.example`, tests, or CI config are present.

## Project structure

```
src/
  app/
    page.tsx              # Dashboard
    scan/page.tsx          # AI Scrap Scanner
    inventory/page.tsx     # Inventory & Ledger
    buyers/page.tsx        # Buyer Match & Lot Bundler
    api/analyze-scrap/     # OpenRouter vision endpoint (+ demo fallback)
    api/health/            # DB health check
    layout.tsx, globals.css
  components/
    AppShell.tsx           # Sidebar / mobile nav / currency toggle
    ui.tsx                 # Shared UI primitives (Card, GradeBadge, etc.)
  lib/
    types.ts               # Materials, grades, InventoryItem, Buyer, ScanResult
    materials.ts            # Reference rates, CO2 factors, scan-result builder
    seed.ts                 # Demo inventory + buyer directory
    store.tsx               # React context store + localStorage persistence
  db/
    index.ts, schema.ts     # Drizzle/Postgres scaffold (unused by UI so far)
```
