const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT || 8080);
const CACHE_TTL_MS = 120_000;
const FETCH_TIMEOUT_MS = 8_000;

const API_BASE = 'https://diaphano.us/insiders/api';
const BUYS_URL = `${API_BASE}/buys.json`;
const CLUSTERS_URL = `${API_BASE}/clusters.json`;
const UPSTREAM_HEADERS = {
  accept: 'application/json, */*',
  'user-agent': 'Form4WhaleRadar/1.0 (+https://diaphano.us/insiders/)',
};

const CONFIG = {
  proCheckoutUrl: process.env.INSIDER_PRO_CHECKOUT_URL || 'https://diaphano.us/insiders/',
  apiBase: API_BASE,
};

// Graceful fallback preview data used only when upstream JSON endpoints are warming up or unreachable.
function edgarForm4SearchUrl(ticker) {
  return `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${encodeURIComponent(ticker)}&type=4&dateb=&owner=include&count=40`;
}

const FALLBACK_BUYS = [
  {
    id: 'sample-nvda-1',
    ticker: 'NVDA',
    company: 'NVIDIA Corporation',
    insider: 'Tench Coxe',
    title: 'Director',
    transaction_type: 'P - Purchase',
    shares: 15000,
    price: 138.40,
    value: 2076000,
    filing_date: '2026-12-27',
    trade_date: '2026-12-24',
    is_cluster: true,
    cluster_count: 3,
    sec_url: edgarForm4SearchUrl('NVDA'),
    is_sample: true,
  },
  {
    id: 'sample-nvda-2',
    ticker: 'NVDA',
    company: 'NVIDIA Corporation',
    insider: 'Mark A. Stevens',
    title: 'Director',
    transaction_type: 'P - Purchase',
    shares: 6500,
    price: 137.95,
    value: 896675,
    filing_date: '2026-12-26',
    trade_date: '2026-12-23',
    is_cluster: true,
    cluster_count: 3,
    sec_url: edgarForm4SearchUrl('NVDA'),
    is_sample: true,
  },
  {
    id: 'sample-nvda-3',
    ticker: 'NVDA',
    company: 'NVIDIA Corporation',
    insider: 'Dawn E. Hudson',
    title: 'Director',
    transaction_type: 'P - Purchase',
    shares: 1200,
    price: 139.10,
    value: 166920,
    filing_date: '2026-12-25',
    trade_date: '2026-12-23',
    is_cluster: true,
    cluster_count: 3,
    sec_url: edgarForm4SearchUrl('NVDA'),
    is_sample: true,
  },
  {
    id: 'sample-aapl-1',
    ticker: 'AAPL',
    company: 'Apple Inc.',
    insider: 'Arthur D. Levinson',
    title: 'Chairman of the Board',
    transaction_type: 'P - Purchase',
    shares: 4000,
    price: 248.20,
    value: 992800,
    filing_date: '2026-12-26',
    trade_date: '2026-12-23',
    is_cluster: false,
    cluster_count: 1,
    sec_url: edgarForm4SearchUrl('AAPL'),
    is_sample: true,
  },
  {
    id: 'sample-msft-1',
    ticker: 'MSFT',
    company: 'Microsoft Corporation',
    insider: 'Reid G. Hoffman',
    title: 'Director',
    transaction_type: 'P - Purchase',
    shares: 1000,
    price: 441.50,
    value: 441500,
    filing_date: '2026-12-24',
    trade_date: '2026-12-22',
    is_cluster: false,
    cluster_count: 1,
    sec_url: edgarForm4SearchUrl('MSFT'),
    is_sample: true,
  },
  {
    id: 'sample-crwd-1',
    ticker: 'CRWD',
    company: 'CrowdStrike Holdings Inc.',
    insider: 'Burt W. Podbere',
    title: 'CFO',
    transaction_type: 'P - Purchase',
    shares: 1800,
    price: 358.00,
    value: 644400,
    filing_date: '2026-12-26',
    trade_date: '2026-12-23',
    is_cluster: true,
    cluster_count: 2,
    sec_url: edgarForm4SearchUrl('CRWD'),
    is_sample: true,
  },
  {
    id: 'sample-crwd-2',
    ticker: 'CRWD',
    company: 'CrowdStrike Holdings Inc.',
    insider: 'Sameer K. Gandhi',
    title: 'Director',
    transaction_type: 'P - Purchase',
    shares: 900,
    price: 355.60,
    value: 320040,
    filing_date: '2026-12-25',
    trade_date: '2026-12-22',
    is_cluster: true,
    cluster_count: 2,
    sec_url: edgarForm4SearchUrl('CRWD'),
    is_sample: true,
  },
  {
    id: 'sample-jpm-1',
    ticker: 'JPM',
    company: 'JPMorgan Chase & Co.',
    insider: 'Todd A. Combs',
    title: 'Director',
    transaction_type: 'P - Purchase',
    shares: 350,
    price: 242.80,
    value: 84980,
    filing_date: '2026-12-24',
    trade_date: '2026-12-20',
    is_cluster: false,
    cluster_count: 1,
    sec_url: edgarForm4SearchUrl('JPM'),
    is_sample: true,
  },
  {
    id: 'sample-lly-1',
    ticker: 'LLY',
    company: 'Eli Lilly and Company',
    insider: 'Juan R. Luciano',
    title: 'Director',
    transaction_type: 'P - Purchase',
    shares: 250,
    price: 786.00,
    value: 196500,
    filing_date: '2026-12-23',
    trade_date: '2026-12-19',
    is_cluster: false,
    cluster_count: 1,
    sec_url: edgarForm4SearchUrl('LLY'),
    is_sample: true,
  },
  {
    id: 'sample-avgo-1',
    ticker: 'AVGO',
    company: 'Broadcom Inc.',
    insider: 'Harry L. You',
    title: 'Director',
    transaction_type: 'P - Purchase',
    shares: 1500,
    price: 229.40,
    value: 344100,
    filing_date: '2026-12-23',
    trade_date: '2026-12-20',
    is_cluster: false,
    cluster_count: 1,
    sec_url: edgarForm4SearchUrl('AVGO'),
    is_sample: true,
  },
  {
    id: 'sample-pltr-1',
    ticker: 'PLTR',
    company: 'Palantir Technologies Inc.',
    insider: 'Alexander D. Moore',
    title: 'Director',
    transaction_type: 'P - Purchase',
    shares: 3200,
    price: 76.25,
    value: 244000,
    filing_date: '2026-12-22',
    trade_date: '2026-12-19',
    is_cluster: true,
    cluster_count: 2,
    sec_url: edgarForm4SearchUrl('PLTR'),
    is_sample: true,
  },
  {
    id: 'sample-pltr-2',
    ticker: 'PLTR',
    company: 'Palantir Technologies Inc.',
    insider: 'Lauren E. Friedman Stat',
    title: 'Director',
    transaction_type: 'P - Purchase',
    shares: 800,
    price: 75.90,
    value: 60720,
    filing_date: '2026-12-22',
    trade_date: '2026-12-18',
    is_cluster: true,
    cluster_count: 2,
    sec_url: edgarForm4SearchUrl('PLTR'),
    is_sample: true,
  },
  {
    id: 'sample-panw-1',
    ticker: 'PANW',
    company: 'Palo Alto Networks Inc.',
    insider: 'Aparna Bawa',
    title: 'Director',
    transaction_type: 'P - Purchase',
    shares: 210,
    price: 191.00,
    value: 40110,
    filing_date: '2026-12-21',
    trade_date: '2026-12-18',
    is_cluster: false,
    cluster_count: 1,
    sec_url: edgarForm4SearchUrl('PANW'),
    is_sample: true,
  },
  {
    id: 'sample-intc-1',
    ticker: 'INTC',
    company: 'Intel Corporation',
    insider: 'Lip-Bu Tan',
    title: 'CEO',
    transaction_type: 'P - Purchase',
    shares: 50000,
    price: 21.15,
    value: 1057500,
    filing_date: '2026-12-20',
    trade_date: '2026-12-18',
    is_cluster: false,
    cluster_count: 1,
    sec_url: edgarForm4SearchUrl('INTC'),
    is_sample: true,
  },
];

const FALLBACK_CLUSTERS = [
  {
    ticker: 'NVDA',
    company: 'NVIDIA Corporation',
    insiders_count: 3,
    total_value: 3139595,
    latest_filing_date: '2026-12-27',
    insiders: ['Tench Coxe', 'Mark A. Stevens', 'Dawn E. Hudson'],
    sec_url: edgarForm4SearchUrl('NVDA'),
    is_sample: true,
  },
  {
    ticker: 'CRWD',
    company: 'CrowdStrike Holdings Inc.',
    insiders_count: 2,
    total_value: 964440,
    latest_filing_date: '2026-12-26',
    insiders: ['Burt W. Podbere', 'Sameer K. Gandhi'],
    sec_url: edgarForm4SearchUrl('CRWD'),
    is_sample: true,
  },
  {
    ticker: 'PLTR',
    company: 'Palantir Technologies Inc.',
    insiders_count: 2,
    total_value: 304720,
    latest_filing_date: '2026-12-22',
    insiders: ['Alexander D. Moore', 'Lauren E. Friedman Stat'],
    sec_url: edgarForm4SearchUrl('PLTR'),
    is_sample: true,
  },
];

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------------------------------------------------------------------------
// Auth Hook — swap with Firebase Admin SDK verifyIdToken on Cloud Run deploy:
//
// const admin = require('firebase-admin');
// if (!admin.apps.length) admin.initializeApp();
// async function resolveUser(req) {
//   const header = req.headers.authorization || '';
//   if (header.startsWith('Bearer ')) {
//     const decoded = await admin.auth().verifyIdToken(header.slice(7));
//     return { uid: decoded.uid, email: decoded.email || null, auth: 'firebase' };
//   }
//   return { uid: 'demo-user', email: null, auth: 'demo' };
// }
// ---------------------------------------------------------------------------
async function resolveUser(req) {
  const demoUid = req.headers['x-demo-user'];
  if (typeof demoUid === 'string' && demoUid.trim()) {
    return { uid: demoUid.trim().slice(0, 64), auth: 'demo-header' };
  }
  return { uid: 'demo-user', auth: 'demo' };
}

// ---------------------------------------------------------------------------
// Firestore-ready Watchlist Store Adapter
// Replace createMemoryWatchlistStore() with Firestore `users/{uid}/watchlists`
// when deploying with Firebase Admin SDK.
// ---------------------------------------------------------------------------
function createMemoryWatchlistStore() {
  const store = new Map();

  function ensureDefaults(uid) {
    if (!store.has(uid)) {
      store.set(uid, [
        { id: 'wl-nvda', label: 'NVDA', ticker: 'NVDA', keyword: 'NVDA', clusterOnly: false, minValue: 0, enabled: true },
        { id: 'wl-aapl', label: 'AAPL', ticker: 'AAPL', keyword: 'AAPL', clusterOnly: false, minValue: 0, enabled: true },
        { id: 'wl-msft', label: 'MSFT', ticker: 'MSFT', keyword: 'MSFT', clusterOnly: false, minValue: 0, enabled: true },
        { id: 'wl-cluster-100k', label: 'Cluster Buys >$100k', ticker: '', keyword: '', clusterOnly: true, minValue: 100000, enabled: true },
      ]);
    }
    return store.get(uid);
  }

  return {
    name: 'in-memory',
    async list(uid) {
      return ensureDefaults(uid).map((item) => ({ ...item }));
    },
    async create(uid, payload) {
      const lists = ensureDefaults(uid);
      const item = {
        id: 'wl-' + crypto.randomBytes(6).toString('hex'),
        label: payload.label,
        ticker: payload.ticker || '',
        keyword: payload.keyword || '',
        clusterOnly: Boolean(payload.clusterOnly),
        minValue: Number(payload.minValue) || 0,
        enabled: true,
        createdAt: new Date().toISOString(),
      };
      lists.push(item);
      return { ...item };
    },
    async update(uid, id, patch) {
      const lists = ensureDefaults(uid);
      const target = lists.find((x) => x.id === id);
      if (!target) return null;
      if (typeof patch.label === 'string' && patch.label.trim()) target.label = patch.label.trim().slice(0, 60);
      if (typeof patch.ticker === 'string') target.ticker = patch.ticker.trim().toUpperCase().slice(0, 16);
      if (typeof patch.keyword === 'string') target.keyword = patch.keyword.trim().slice(0, 60);
      if (typeof patch.clusterOnly === 'boolean') target.clusterOnly = patch.clusterOnly;
      if (typeof patch.minValue === 'number' && Number.isFinite(patch.minValue) && patch.minValue >= 0) {
        target.minValue = patch.minValue;
      }
      if (typeof patch.enabled === 'boolean') target.enabled = patch.enabled;
      target.updatedAt = new Date().toISOString();
      return { ...target };
    },
    async remove(uid, id) {
      const lists = ensureDefaults(uid);
      const idx = lists.findIndex((x) => x.id === id);
      if (idx === -1) return false;
      lists.splice(idx, 1);
      return true;
    },
  };
}

const watchlists = createMemoryWatchlistStore();

// ---------------------------------------------------------------------------
// Upstream JSON Fetching & Normalization (120s in-memory cache)
// ---------------------------------------------------------------------------
let upstreamCache = {
  ts: 0,
  cachedAt: null,
  source: 'empty',
  buys: [],
  clusters: [],
  inFlight: null,
};

function toNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const cleaned = String(v || '').replace(/[$,\s]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function safeSecUrl(url, ticker) {
  const raw = String(url || '').trim();
  if (raw && /^https?:\/\//i.test(raw)) return raw;
  return edgarForm4SearchUrl(ticker || '');
}

function unwrapArray(data, keys) {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') {
    for (const k of keys) {
      if (Array.isArray(data[k])) return data[k];
    }
  }
  return [];
}

function normalizeBuy(raw, clusterMap) {
  const ticker = String(raw.ticker || raw.symbol || raw.issuer_ticker || '').trim().toUpperCase();
  const company = String(raw.issuer_name || raw.company || raw.company_name || raw.issuer || ticker || 'Unknown Issuer').trim();
  const insider = String(raw.owner_name || raw.insider || raw.insider_name || raw.reporting_owner || raw.owner || raw.name || 'Insider').trim();
  const title = String(raw.owner_role || raw.title || raw.role || raw.relationship || raw.insider_title || 'Officer / Director').trim();
  const shares = toNumber(raw.shares ?? raw.qty ?? raw.quantity);
  const price = toNumber(raw.price ?? raw.avg_price ?? raw.transaction_price);
  const computedValue = shares > 0 && price > 0 ? shares * price : 0;
  const value = toNumber(raw.value_usd ?? raw.value ?? raw.total_value ?? raw.amount ?? raw.usd_value) || computedValue;
  const filingDate = String(raw.filing_date || raw.filingDate || raw.filed_at || raw.filed || '').slice(0, 10);
  const tradeDate = String(raw.tx_date || raw.trade_date || raw.transaction_date || raw.transactionDate || raw.date || filingDate).slice(0, 10);
  const clusterInfo = ticker ? clusterMap.get(ticker) : null;
  const isCluster = Boolean(raw.is_cluster || raw.cluster || raw.cluster_buy || clusterInfo);
  const clusterCount = toNumber(raw.insider_count ?? raw.cluster_count ?? raw.insiders_count ?? raw.cluster_insiders)
    || (clusterInfo ? clusterInfo.insiders_count : (isCluster ? 2 : 1));

  return {
    ...raw,
    id: String(raw.id || `${ticker}-${insider}-${filingDate}-${Math.round(value)}`).replace(/\s+/g, '-'),
    ticker,
    company,
    insider,
    title,
    transaction_type: String(raw.tx_label || raw.transaction_type || raw.type || raw.tx_code || 'Open-Market Buy'),
    shares,
    price,
    value,
    filing_date: filingDate,
    trade_date: tradeDate,
    is_cluster: isCluster,
    cluster_count: clusterCount,
    sec_url: safeSecUrl(raw.filing_url || raw.sec_url || raw.secUrl || raw.url, ticker),
  };
}

function normalizeCluster(raw) {
  const ticker = String(raw.ticker || raw.symbol || '').trim().toUpperCase();
  const rawInsiders = Array.isArray(raw.insiders) ? raw.insiders : [];
  const insiderNames = rawInsiders
    .map((x) => (typeof x === 'string' ? x : String(x && (x.owner_name || x.name || x.insider) || '').trim()))
    .filter(Boolean);
  const firstFilingUrl = rawInsiders.find((x) => x && typeof x === 'object' && x.filing_url)?.filing_url;
  return {
    ...raw,
    ticker,
    company: String(raw.issuer_name || raw.company || raw.company_name || raw.issuer || ticker).trim(),
    insiders_count: toNumber(raw.insider_count ?? raw.insiders_count ?? raw.cluster_count ?? raw.count) || insiderNames.length || 2,
    total_value: toNumber(raw.total_value_usd ?? raw.total_value ?? raw.value ?? raw.amount),
    latest_filing_date: String(raw.latest_buy_date || raw.latest_filing_date || raw.filing_date || raw.last_filed || raw.date || '').slice(0, 10),
    insiders: insiderNames,
    sec_url: safeSecUrl(raw.filing_url || raw.sec_url || raw.secUrl || raw.url || firstFilingUrl, ticker),
  };
}

async function fetchJsonStrict(url) {
  const resp = await fetch(url, {
    headers: UPSTREAM_HEADERS,
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status} from ${url}`);
  const contentType = String(resp.headers.get('content-type') || '').toLowerCase();
  const text = await resp.text();
  if (!contentType.includes('json') && text.trimStart().startsWith('<')) {
    throw new Error(`Non-JSON HTML response from ${url}`);
  }
  return JSON.parse(text);
}

async function fetchInsidersData(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && upstreamCache.ts > 0 && now - upstreamCache.ts < CACHE_TTL_MS) {
    return { ...upstreamCache, cached: true };
  }

  if (upstreamCache.inFlight) {
    return upstreamCache.inFlight;
  }

  const job = (async () => {
    try {
      const [buysJson, clustersJson] = await Promise.all([
        fetchJsonStrict(BUYS_URL),
        fetchJsonStrict(CLUSTERS_URL),
      ]);

      const rawClusters = unwrapArray(clustersJson, ['clusters', 'items', 'results', 'data']);
      const clusters = rawClusters.map(normalizeCluster).filter((c) => c.ticker);
      const clusterMap = new Map(clusters.map((c) => [c.ticker, c]));

      const rawBuys = unwrapArray(buysJson, ['buys', 'items', 'results', 'transactions', 'data']);
      const buys = rawBuys.map((r) => normalizeBuy(r, clusterMap)).filter((b) => b.ticker || b.insider);

      if (!buys.length && !clusters.length) {
        throw new Error('Upstream returned empty buys and clusters arrays');
      }

      const ts = Date.now();
      upstreamCache = {
        ts,
        cachedAt: new Date(ts).toISOString(),
        source: 'live',
        buys,
        clusters,
        inFlight: null,
      };
      return { ...upstreamCache, cached: false };
    } catch (err) {
      const ts = Date.now();
      if (upstreamCache.source === 'live' && upstreamCache.buys.length) {
        upstreamCache = {
          ...upstreamCache,
          ts,
          cachedAt: new Date(ts).toISOString(),
          inFlight: null,
        };
        return { ...upstreamCache, cached: true, stale: true, warning: err.message };
      }

      upstreamCache = {
        ts,
        cachedAt: new Date(ts).toISOString(),
        source: 'fallback',
        buys: FALLBACK_BUYS,
        clusters: FALLBACK_CLUSTERS,
        inFlight: null,
      };
      return { ...upstreamCache, cached: false, warning: err.message };
    }
  })();

  upstreamCache.inFlight = job;
  return job;
}

function matchesRule(buy, rule) {
  if (rule.clusterOnly && !buy.is_cluster) return false;
  if (rule.minValue > 0 && toNumber(buy.value) < rule.minValue) return false;
  if (rule.ticker && String(buy.ticker || '').toUpperCase() !== rule.ticker.toUpperCase()) return false;
  if (rule.keyword) {
    const kw = rule.keyword.toLowerCase();
    const hay = `${buy.ticker} ${buy.company} ${buy.insider} ${buy.title}`.toLowerCase();
    if (!hay.includes(kw)) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// API Routes
// ---------------------------------------------------------------------------
app.get('/api/health', async (_req, res) => {
  if (upstreamCache.ts === 0) {
    await fetchInsidersData();
  }
  res.json({
    status: 'ok',
    service: 'form4-whale-radar',
    upstream_cached_at: upstreamCache.cachedAt,
    buys_count: upstreamCache.buys.length,
    clusters_count: upstreamCache.clusters.length,
    upstream_source: upstreamCache.source,
  });
});

app.get('/api/config', (_req, res) => {
  res.json(CONFIG);
});

app.get('/api/insiders/buys', async (req, res) => {
  const data = await fetchInsidersData(req.query.refresh === '1');
  const q = String(req.query.q || '').trim().toLowerCase();
  const clusterOnly = req.query.cluster === 'true' || req.query.cluster === '1';
  const minValue = toNumber(req.query.minValue);

  const buys = data.buys.filter((b) => {
    if (clusterOnly && !b.is_cluster) return false;
    if (minValue > 0 && toNumber(b.value) < minValue) return false;
    if (q) {
      const hay = `${b.ticker} ${b.company} ${b.insider} ${b.title}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  res.json({
    updatedAt: data.cachedAt,
    cached: Boolean(data.cached),
    source: data.source,
    count: buys.length,
    buys,
  });
});

app.get('/api/insiders/clusters', async (req, res) => {
  const data = await fetchInsidersData(req.query.refresh === '1');
  res.json({
    updatedAt: data.cachedAt,
    cached: Boolean(data.cached),
    source: data.source,
    count: data.clusters.length,
    clusters: data.clusters,
  });
});

app.get('/api/watchlists', async (req, res) => {
  const user = await resolveUser(req);
  const [lists, data] = await Promise.all([watchlists.list(user.uid), fetchInsidersData()]);
  const enriched = lists.map((wl) => ({
    ...wl,
    liveHits: data.buys.filter((b) => matchesRule(b, wl)).length,
  }));
  res.json({ storage: watchlists.name, user: user.uid, watchlists: enriched });
});

app.post('/api/watchlists', async (req, res) => {
  const user = await resolveUser(req);
  const body = req.body || {};
  const label = String(body.label || '').trim().slice(0, 60);
  const ticker = String(body.ticker || '').trim().toUpperCase().slice(0, 16);
  const keyword = String(body.keyword || '').trim().slice(0, 60);
  const clusterOnly = Boolean(body.clusterOnly);
  const minValue = Math.max(0, toNumber(body.minValue));

  if (!label) {
    return res.status(400).json({ error: 'label is required' });
  }
  const created = await watchlists.create(user.uid, {
    label,
    ticker,
    keyword,
    clusterOnly,
    minValue,
  });
  res.status(201).json(created);
});

app.patch('/api/watchlists/:id', async (req, res) => {
  const user = await resolveUser(req);
  const body = req.body || {};
  const patch = {};
  if (typeof body.label === 'string') patch.label = body.label;
  if (typeof body.ticker === 'string') patch.ticker = body.ticker;
  if (typeof body.keyword === 'string') patch.keyword = body.keyword;
  if (typeof body.clusterOnly === 'boolean') patch.clusterOnly = body.clusterOnly;
  if (body.minValue !== undefined) patch.minValue = Math.max(0, toNumber(body.minValue));
  if (typeof body.enabled === 'boolean') patch.enabled = body.enabled;

  const updated = await watchlists.update(user.uid, req.params.id, patch);
  if (!updated) return res.status(404).json({ error: 'not_found' });
  res.json(updated);
});

app.delete('/api/watchlists/:id', async (req, res) => {
  const user = await resolveUser(req);
  const removed = await watchlists.remove(user.uid, req.params.id);
  if (!removed) return res.status(404).json({ error: 'not_found' });
  res.json({ deleted: true, id: req.params.id });
});

app.listen(PORT, () => {
  console.log(`Form 4 Whale Radar listening on port ${PORT}`);
  fetchInsidersData().catch(() => {});
});
