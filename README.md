# RepairRelay AI

RepairRelay AI is a standalone MVP for property maintenance triage. It turns resident repair requests into prioritized work orders, habitability and safety scores, vendor matches, resident updates, and an audit trail.

## Stack

- Vite + React + TypeScript frontend
- Express + TypeScript API
- Deterministic demo triage when no AI keys are present
- Optional provider abstraction for OpenAI, Anthropic, or Gemini
- In-memory demo run history for the MVP

## Quick Start

```bash
npm install
npm run dev
```

The web app runs on `http://localhost:5173` and proxies API calls to `http://localhost:4174`.

Build both frontend and API:

```bash
npm run build
npm start
```

Production start serves the compiled Vite app from the Express server.

## Environment Variables

Copy `.env.example` to `.env` and fill only what you need:

```bash
AI_PROVIDER=demo
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
GEMINI_API_KEY=
AI_MODEL=
PORT=4174
APP_ORIGIN=http://localhost:5173
```

Supported `AI_PROVIDER` values:

- `demo` uses the deterministic triage engine.
- `openai` calls the OpenAI chat completions API when `OPENAI_API_KEY` is set.
- `anthropic` calls Anthropic messages when `ANTHROPIC_API_KEY` is set.
- `gemini` calls Gemini generate content when `GEMINI_API_KEY` is set.

If a selected provider key is missing or the provider response cannot be parsed, RepairRelay falls back to deterministic triage.

## API

### `GET /api/health`

Returns service status, selected provider, demo mode, and timestamp.

### `GET /api/runs/maintenance`

Returns recent maintenance triage runs from the in-memory demo store.

### `POST /api/runs/maintenance`

Request body:

```json
{
  "residentName": "Maya Chen",
  "unit": "4B",
  "channel": "sms",
  "requestText": "There is water coming through the bathroom ceiling...",
  "propertyType": "mid-rise",
  "afterHours": true,
  "photoNotes": "Photo shows wet floor and stained ceiling.",
  "vendorPreference": "",
  "config": {
    "propertyName": "Harbor Ridge Apartments",
    "residentTone": "warm",
    "emergencyThreshold": 76,
    "autoDispatch": true
  }
}
```

Response includes category, urgency, habitability risk, safety risk, matched vendor, resident message, work order payload, audit trail, estimated AI cost, credits used, and time saved.

## Dashboard Surfaces

- Resident request simulator
- Triage board with urgency, habitability, and safety scoring
- Vendor dispatch queue
- Resident update composer
- Run history
- Usage credits
- AI cost tracking
- Time saved metrics
- Configuration panel for tone, emergency threshold, and dispatch behavior

## Deployment

### Vercel Frontend + Render/Railway API

1. Deploy the frontend from `dist/client`.
2. Deploy the API with:

   ```bash
   npm ci
   npm run build
   npm start
   ```

3. Set `APP_ORIGIN` to the frontend URL on the API host.
4. Configure the frontend host to route `/api/*` to the API service or deploy the full Express server as one service.

### Single Service

The simplest MVP deployment is one Node service. `npm start` serves both `dist/server` and `dist/client`.

## Production Upgrade Path

- Replace the in-memory run store with Supabase or Postgres tables for properties, residents, vendors, work orders, runs, and audit events.
- Add BullMQ + Redis for long-running OCR, photo vision, PMS sync, and webhook jobs.
- Add vendor availability rules, blackout windows, SLA timers, and manager approval gates.
- Add optional image analysis for resident-uploaded photos.
- Add SMS/email delivery through Twilio, SendGrid, or a PMS-native messaging API.

## Billing and Cost Optimization

- Use Stripe subscriptions for unit-count plans and metered credits.
- Store each run's `creditsUsed`, `estimatedUsd`, provider, and token counts.
- Batch low-risk routine tickets and reserve live LLM calls for ambiguous or high-risk requests.
- Cache vendor matching and property policy context per property.
- Use deterministic rules for known emergency escalations before calling a model.

## Launch Checklist

- Connect production provider key and set `AI_PROVIDER`.
- Add property-specific emergency policies and vendor roster.
- Test lockout, active leak, electrical hazard, no heat/no AC, pest, appliance, and routine repair scenarios.
- Configure SMS/email/webhook delivery.
- Add manager approval thresholds for auto-dispatch.
- Verify audit trail export and retention policy.

## Growth Channels

- Property manager associations and regional multifamily owner groups
- Maintenance coordination agencies and virtual assistant firms
- PMS marketplace listings
- Case studies around faster emergency routing and reduced resident follow-up
- Partnerships with preferred vendor networks
