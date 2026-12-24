// k6 load test: fixed arrival rate, many distinct paths per endpoint, contract hashes checked under load.
// Read-only: GET requests only. Never point this at production.
//   k6 run -e RATE=30 -e DURATION=60s -e OUT=perf/results/x.json perf/load.js
import http from "k6/http";
import { sha256 } from "k6/crypto";
import { Counter } from "k6/metrics";

const S = JSON.parse(open("./sessions.json"));
const IDS = JSON.parse(open("./ids.json"));
const LOCK = JSON.parse(open("./contract.lock.json"));
const BASE = __ENV.BASE_URL || "http://127.0.0.1:3000";
const RATE = Number(__ENV.RATE || 30);
const ONLY = (__ENV.ONLY || "").split(",").filter(Boolean); // restrict to some endpoints (isolated runs)
const contractMismatch = new Counter("contract_mismatch");
const contractChecked = new Counter("contract_checked");

http.setResponseCallback(http.expectedStatuses(200));

const custs = S.customers.filter((c) => IDS.orders[c.email]);
const ADM = S.admin.cookie;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const PLAT = ["instagram", "tiktok", "youtube", "x", "facebook", "telegram"];
const CATS = ["cat-lifestyle", "cat-tech", "cat-finance", "cat-entertainment", "cat-gaming", "cat-travel"];
const WORDS = ["Fashion", "Tech", "Finance", "Memes", "Gaming", "Travel", "Instagram", "TikTok", "account 1", "account 22", "Niche"];

function shopQuery() {
  const p = [];
  if (Math.random() < 0.35) p.push("page=" + ri(1, 150));
  if (Math.random() < 0.3) p.push("platform=" + pick(PLAT));
  if (Math.random() < 0.3) p.push("categoryId=" + pick(CATS));
  if (Math.random() < 0.2) p.push("q=" + encodeURIComponent(pick(WORDS)));
  if (Math.random() < 0.2) p.push("sort=" + pick(["newest", "price_asc", "price_desc", "followers_desc"]));
  if (Math.random() < 0.15) { p.push("minPrice=" + ri(5, 200)); p.push("maxPrice=" + ri(300, 900)); }
  if (Math.random() < 0.3) p.push("pageSize=" + pick([12, 24, 48, 100]));
  return p.length ? "?" + p.join("&") : "";
}

// ep -> { weight, build(): {path, cookie?, area?, lock?} }
const EPS = {
  products_list: { w: 34, build: () => ({ path: "/api/shop/products" + shopQuery() }) },
  product_detail: { w: 22, build: () => ({ path: "/api/shop/products/" + pick(IDS.products) }) },
  categories: { w: 8, build: () => ({ path: "/api/shop/categories", lock: "categories" }) },
  orders_list: { w: 8, build: () => { const c = pick(custs); return { path: "/api/orders", cookie: c.cookie, lock: c === custs[0] ? "orders:A" : c === custs[1] ? "orders:B" : null }; } },
  order_detail: { w: 5, build: () => { const c = pick(custs); return { path: "/api/orders/" + pick(IDS.orders[c.email]), cookie: c.cookie }; } },
  wallet: { w: 8, build: () => { const c = pick(custs); return { path: "/api/wallet", cookie: c.cookie, lock: c === custs[0] ? "wallet:A" : c === custs[1] ? "wallet:B" : null }; } },
  wallet_tx: { w: 4, build: () => ({ path: "/api/wallet/transactions?page=" + ri(1, 40) + "&pageSize=" + pick([10, 20, 50]), cookie: pick(custs).cookie }) },
  notifications: { w: 7, build: () => ({ path: "/api/notifications", cookie: pick(custs).cookie, area: Math.random() < 0.5 ? "customer" : null }) },
  admin_stats: { w: 1, build: () => ({ path: "/api/admin/stats", cookie: ADM, lock: "admin#0" }) },
  admin_users: { w: 0.7, build: () => ({ path: "/api/admin/users", cookie: ADM, lock: "admin#1" }) },
  admin_orders: { w: 0.7, build: () => ({ path: "/api/admin/orders", cookie: ADM, lock: "admin#4" }) },
  admin_products: { w: 0.8, build: () => ({ path: "/api/admin/products?status=published&page=" + ri(1, 20) + "&pageSize=50", cookie: ADM }) },
  admin_inventory: { w: 0.7, build: () => ({ path: "/api/admin/inventory", cookie: ADM, lock: "admin#8" }) },
  admin_transactions: { w: 0.7, build: () => ({ path: "/api/admin/transactions", cookie: ADM, lock: "admin#9" }) },
};
const names = (ONLY.length ? ONLY : Object.keys(EPS)).filter((n) => EPS[n]);
const total = names.reduce((a, n) => a + EPS[n].w, 0);
function pickEp() { let r = Math.random() * total; for (const n of names) { r -= EPS[n].w; if (r <= 0) return n; } return names[0]; }

export const options = {
  discardResponseBodies: false,
  summaryTrendStats: ["med", "p(90)", "p(95)", "p(99)", "max"],
  scenarios: {
    mixed: { executor: "constant-arrival-rate", rate: RATE, timeUnit: "1s", duration: __ENV.DURATION || "60s", preAllocatedVUs: 40, maxVUs: 200 },
  },
  thresholds: Object.fromEntries([
    ["http_req_duration", ["max>=0"]], ["http_req_failed", ["rate>=0"]], ["contract_mismatch", ["count>=0"]], ["contract_checked", ["count>=0"]],
    ...Object.keys(EPS).flatMap((n) => [[`http_req_duration{ep:${n}}`, ["max>=0"]], [`http_req_failed{ep:${n}}`, ["rate>=0"]], [`http_reqs{ep:${n}}`, ["count>=0"]]]),
  ]),
};

export default function () {
  const ep = pickEp();
  const r = EPS[ep].build();
  const headers = {};
  if (r.cookie) headers.Cookie = r.cookie;
  if (r.area) headers["x-mp-area"] = r.area;
  const res = http.get(BASE + r.path, { headers, tags: { ep }, jar: new http.CookieJar() });
  if (r.lock && res.status === 200 && LOCK[r.lock] && !r.area) {
    contractChecked.add(1);
    if (sha256(res.body, "hex") !== LOCK[r.lock].sha) contractMismatch.add(1);
  }
}

export function handleSummary(data) {
  const m = data.metrics, out = { rate: RATE, duration: __ENV.DURATION || "60s", endpoints: {} };
  const g = (k, f) => (m[k] && m[k].values ? m[k].values[f] : undefined);
  const row = (suffix) => ({ n: g("http_reqs" + suffix, "count"), p50: g("http_req_duration" + suffix, "med"), p95: g("http_req_duration" + suffix, "p(95)"), p99: g("http_req_duration" + suffix, "p(99)"), max: g("http_req_duration" + suffix, "max"), err: g("http_req_failed" + suffix, "rate") });
  out.all = { n: g("http_reqs", "count"), p50: g("http_req_duration", "med"), p95: g("http_req_duration", "p(95)"), p99: g("http_req_duration", "p(99)"), max: g("http_req_duration", "max"), err: g("http_req_failed", "rate") };
  for (const n of Object.keys(EPS)) { const r = row(`{ep:${n}}`); if (r.n) out.endpoints[n] = r; }
  out.dropped = g("dropped_iterations", "count") || 0;
  out.contract = { checked: g("contract_checked", "count") || 0, mismatch: g("contract_mismatch", "count") || 0 };
  const f = (x) => (x === undefined ? "-" : x.toFixed(1).padStart(8));
  let txt = `rate=${RATE}/s  dropped=${out.dropped}  contract ${out.contract.checked - out.contract.mismatch}/${out.contract.checked} ok\n` + "endpoint".padEnd(20) + "     n      p50      p95      p99      max   err\n";
  for (const [n, r] of [["ALL", out.all], ...Object.entries(out.endpoints)]) txt += n.padEnd(20) + String(r.n).padStart(6) + f(r.p50) + f(r.p95) + f(r.p99) + f(r.max) + "  " + (r.err * 100).toFixed(1) + "%\n";
  const files = { stdout: txt };
  if (__ENV.OUT) files[__ENV.OUT] = JSON.stringify(out, null, 1);
  return files;
}
