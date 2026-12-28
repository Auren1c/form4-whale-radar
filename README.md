# Form 4 Whale Radar

Live SEC Form 4 insider buying & cluster signal terminal built by **Diaphano Data (Aurenic Studio)**. Cloud Run, Firestore, and Firebase Auth ready.

- **Live Insiders Hub:** https://diaphano.us/insiders/
- **Diaphano Data API:** https://diaphano.us/api/
- **Upstream JSON Feeds:** `https://diaphano.us/insiders/api/buys.json` · `https://diaphano.us/insiders/api/clusters.json`

## Features

- Express + CORS caching proxy (120s in-memory TTL) for live SEC Form 4 buys and cluster signals, with graceful preview fallback data if the upstream feed is warming up or unreachable.
- Dark institutional equities UI (`public/index.html`) with KPI strip (total buy volume, cluster buys, distinct tickers, latest filing date), interactive cluster signal cards, search & toggle filters (`Cluster Buys`, `>$50k`, `>$100k`), `sec.gov` filing links, and dynamic Polar Pro CTA from `/api/config`.
- Firestore-ready `/api/watchlists` CRUD (`GET`, `POST`, `PATCH /:id`, `DELETE /:id`) seeded with `NVDA`, `AAPL`, `MSFT`, and `Cluster Buys >$100k`, plus a clean `resolveUser(req)` hook ready for Firebase Admin SDK `verifyIdToken`.

## API Endpoints

| Route | Method | Description |
|---|---|---|
| `/api/health` | `GET` | `{ status, service, upstream_cached_at, buys_count, clusters_count, upstream_source }` |
| `/api/config` | `GET` | `{ proCheckoutUrl, apiBase }` |
| `/api/insiders/buys` | `GET` | Cached SEC Form 4 buys (supports `?q=`, `?cluster=true`, `?minValue=50000`) |
| `/api/insiders/clusters` | `GET` | Cached multi-insider cluster buy signals |
| `/api/watchlists` | `GET` | List user watchlists enriched with live hit counts |
| `/api/watchlists` | `POST` | Create a watchlist rule (`label`, `ticker`, `keyword`, `clusterOnly`, `minValue`) |
| `/api/watchlists/:id` | `PATCH` | Update or pause/resume a watchlist rule |
| `/api/watchlists/:id` | `DELETE` | Delete a watchlist rule |

## Environment Variables

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `8080` | HTTP listen port (Cloud Run injects `PORT`) |
| `INSIDER_PRO_CHECKOUT_URL` | `https://diaphano.us/insiders/` | Polar Pro checkout URL rendered in header/footer CTAs |

## 1-Prompt Deploy to Google Cloud Run

Open this repository in **Antigravity App → Remote** (or paste into your Cloud Run deployment agent) with this single prompt:

> "Deploy `https://github.com/Auren1c/form4-whale-radar` to Google Cloud Run listening on `process.env.PORT` (8080) using the included `Dockerfile`. Set `INSIDER_PRO_CHECKOUT_URL` to your Polar checkout link if applicable, wire Firebase Admin SDK `verifyIdToken` inside `resolveUser(req)` and swap `createMemoryWatchlistStore()` for Cloud Firestore under `users/{uid}/watchlists`, then verify `/api/health`, `/api/insiders/buys`, and `/api/watchlists` live."

### Manual `gcloud` Deploy

```bash
gcloud run deploy form4-whale-radar \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars INSIDER_PRO_CHECKOUT_URL=https://diaphano.us/insiders/
```

## Local Development

```bash
npm install
PORT=8091 npm start
```
