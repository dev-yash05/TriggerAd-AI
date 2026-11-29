# TRIGGERAD AI
### Context-Aware Hyper-Local Ad Engine

Built with **Next.js (App Router)**, **TypeScript**, **MongoDB**, **Tailwind CSS**, and the **Google Gemini API**.

TriggerAd AI evaluates live weather and Air Quality Index (AQI) signals against a configurable rule engine to dynamically activate location-based ad campaigns. It uses **Gemini 2.5 Flash** (structured JSON output) to generate localized ad copy on the fly, backed by a two-layer MongoDB TTL caching architecture to minimize latency and LLM costs.

---

## KEY FEATURES

- **Live Environmental Signal Ingestion**: Fetches real-time temperature, weather conditions, and US AQI via Open-Meteo (Geocoding, Weather, and Air Quality APIs).
- **Configurable Rule Engine**: Evaluates active campaigns sorted by priority against live or overridden signals (`gt`, `gte`, `lt`, `lte`, `eq`, `neq`) with wildcard (`*`) or city-specific targeting.
- **Structured AI Creative Generation**: Integrates `@google/genai` (`gemini-2.5-flash` with `responseSchema`) to generate hyper-local headlines, subtext, and CTAs tailored to exact city conditions.
- **Two-Layer MongoDB TTL Caching**:
  - **SignalCache (30-minute TTL)**: Caches external weather/AQI API responses per city.
  - **CreativeCache (6-hour TTL)**: Caches generated ad copy using bucketed AQI/temperature keys to maximize cache hit rates and drop serving latency from ~2-7s to under 100ms.
- **Interactive Campaign Simulator**: Test multi-city live signals, override weather/AQI with sliders, preview rendered ads, and inspect real-time execution traces (cache hits vs. misses, latency breakdown).
- **Real-Time Analytics Dashboard**: Tracks impressions, clicks, CTR, cache hit rate, and average latency using MongoDB aggregation pipelines and Recharts.

---

## SYSTEM ARCHITECTURE

```text
Client / Simulator Request
  │
  ▼
Signal Cache (MongoDB TTL: 30m) ──► On Miss: Open-Meteo Weather & AQI API
  │
  ▼
Rule Evaluation Engine ──► Matches Active Campaigns (Priority-Sorted)
  │
  ▼
Creative Cache (MongoDB TTL: 6h) ──► On Miss: Gemini 2.5 Flash (JSON Schema)
  │
  ▼
Serve Ad + Log Impression ──► On CTA Click: Log Click & Update Live CTR
```

---

## TECH STACK

- **Framework**: Next.js (App Router), React, TypeScript
- **Styling & Charts**: Tailwind CSS, Lucide Icons, Recharts
- **Database & ODM**: MongoDB Atlas, Mongoose (with TTL & Compound Indexes)
- **AI / LLM**: Google Gemini API (`@google/genai`, `gemini-2.5-flash`)
- **External Data**: Open-Meteo Geocoding, Weather & Air Quality APIs
- **Validation**: Zod

---

## API REFERENCE

- `GET /api/serve`: Core ad-serving pipeline. Accepts `?city=Delhi` and optional simulator overrides (`&tempC=40&aqi=220&condition=haze`).
- `POST /api/track`: Records impression and click telemetry events along with cache-hit flags and latency metrics.
- `GET, POST /api/campaigns`: Lists all campaigns or creates a new campaign with custom trigger rules.
- `PATCH, DELETE /api/campaigns/[id]`: Toggles campaign active/paused status or deletes a campaign.
- `GET /api/analytics`: Runs MongoDB aggregation pipelines for overall CTR, cache hit rate, city breakdown, and per-campaign performance.

---

## GETTING STARTED

### 1. Clone and install dependencies
```bash
git clone https://github.com/dev-yash05/triggerad-ai.git
cd triggerad-ai
npm install
```

### 2. Configure environment variables in `.env.local`
```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/triggerad_ai?retryWrites=true&w=majority
GEMINI_API_KEY=your_gemini_api_key_here
```

### 3. Seed sample campaigns
```bash
npx tsx --env-file=.env.local scripts/seed.ts
```

### 4. Run the development server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the Analytics Dashboard, `/simulator` to test live ad serving, and `/campaigns` to manage trigger rules.

---

## DEPLOYMENT (VERCEL)

1. Push the repository to GitHub and import it into Vercel.
2. Add `MONGODB_URI` and `GEMINI_API_KEY` under **Project Settings -> Environment Variables**.
3. Ensure your MongoDB Atlas cluster allows network access (`0.0.0.0/0`) for Vercel's serverless functions.
4. Deploy.

