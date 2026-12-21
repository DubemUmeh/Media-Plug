// Contract lock: snapshot status + key headers + body hash of every case.
//   node perf/contract.mjs record   -> writes perf/contract.lock.json (record ONCE, never re-record)
//   node perf/contract.mjs check    -> compares live responses against the lock, exits 1 on any difference
import { createHash } from "node:crypto";
import fs from "node:fs";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const S = JSON.parse(fs.readFileSync("perf/sessions.json", "utf8"));
const IDS = JSON.parse(fs.readFileSync("perf/ids.json", "utf8"));
const withOrders = S.customers.filter((c) => IDS.orders[c.email]);
const [A, B] = [withOrders[0], withOrders[1]];
const ADM = S.admin.cookie;

export const cases = [];
const add = (name, path, as = "anon") => cases.push({ name, path, as });
// --- public
add("health", "/api/health");
add("categories", "/api/shop/categories");
const shopQs = ["", "?page=2", "?page=7&pageSize=24", "?pageSize=100&page=5", "?platform=instagram", "?platform=tiktok&pageSize=24&page=3",
  "?categoryId=cat-tech", "?categoryId=cat-gaming&sort=price_asc", "?sort=price_desc", "?sort=followers_desc", "?q=Fashion", "?q=account%2012",
  "?minPrice=50&maxPrice=300&sort=price_desc", "?minFollowers=20000", "?availability=available", "?status=draft", "?status=all",
  "?page=abc", "?sort=bogus", "?pageSize=0", "?pageSize=500", "?page=-1", "?q=" + "x".repeat(130), "?platform=nope", "?page=100000"];
shopQs.forEach((q, i) => add(`products#${i}`, "/api/shop/products" + q));
["perf-prod-1", "perf-prod-2", "perf-prod-777", "perf-prod-4000", "perf-prod-20" /*draft*/, "prod-ig-fashion-48k", "prod-does-not-exist", "threads-draft-x"].forEach((id, i) => add(`product#${i}`, `/api/shop/products/${id}`));
// --- customer A / B / unauth
const aOrders = IDS.orders[A.email], bOrders = IDS.orders[B.email];
add("orders:anon", "/api/orders"); add("wallet:anon", "/api/wallet"); add("notifications:anon", "/api/notifications");
add("orders:A", "/api/orders", "A"); add("orders:B", "/api/orders", "B");
[aOrders[0], aOrders[3], aOrders[9]].forEach((id, i) => add(`orderA#${i}`, `/api/orders/${id}`, "A"));
add("orderB-by-A", `/api/orders/${bOrders[0]}`, "A"); add("order-missing", "/api/orders/nope", "A"); add("orderA-anon", `/api/orders/${aOrders[0]}`);
add("wallet:A", "/api/wallet", "A"); add("wallet:B", "/api/wallet", "B");
["", "?page=2", "?page=1&pageSize=10", "?pageSize=100", "?page=50", "?page=x"].forEach((q, i) => add(`wtx:A#${i}`, "/api/wallet/transactions" + q, "A"));
add("notifications:A-nohdr", "/api/notifications", "A"); add("notifications:A", "/api/notifications", "A"); add("notifications:B", "/api/notifications", "B");
// --- admin (+ customer cookie must NOT work)
["/api/admin/stats", "/api/admin/users", "/api/admin/users?q=perf", "/api/admin/users?q=amara", "/api/admin/orders", "/api/admin/products?status=published&page=1&pageSize=50",
  "/api/admin/products", "/api/admin/products?status=draft&page=2&pageSize=20", "/api/admin/inventory", "/api/admin/transactions", "/api/notifications"]
  .forEach((p, i) => { add(`admin#${i}`, p, "admin"); if (i < 10) add(`admin-as-customer#${i}`, p, "A"); });

const cookieFor = (as) => (as === "A" ? A.cookie : as === "B" ? B.cookie : as === "admin" ? ADM : "");
export async function run(c) {
  const headers = {}; const ck = cookieFor(c.as); if (ck) headers.cookie = ck;
  if (c.name === "notifications:A" || c.name === "notifications:B") headers["x-mp-area"] = "customer";
  if (c.name === "admin#10") headers["x-mp-area"] = "admin";
  const r = await fetch(BASE + c.path, { headers, redirect: "manual" });
  const body = await r.text();
  return { status: r.status, ct: r.headers.get("content-type"), cc: r.headers.get("cache-control"), vary: r.headers.get("vary"),
    bytes: Buffer.byteLength(body), sha: createHash("sha256").update(body).digest("hex"), body };
}
const mode = process.argv[2];
if (mode === "record" || mode === "check") {
  fs.mkdirSync("perf/.snap", { recursive: true });
  const out = {}; let bad = 0;
  const lock = mode === "check" ? JSON.parse(fs.readFileSync("perf/contract.lock.json", "utf8")) : null;
  for (const c of cases) {
    const r = await run(c);
    const rec = { path: c.path, as: c.as, status: r.status, ct: r.ct, cc: r.cc, vary: r.vary, bytes: r.bytes, sha: r.sha };
    out[c.name] = rec;
    if (mode === "record") fs.writeFileSync(`perf/.snap/${c.name.replace(/[^\w#.-]/g, "_")}.json`, r.body);
    else {
      const l = lock[c.name];
      const diffs = !l ? ["missing in lock"] : ["status", "ct", "cc", "vary", "bytes", "sha"].filter((k) => l[k] !== rec[k]);
      if (diffs.length) { bad++; console.log(`MISMATCH ${c.name} ${c.path} (${c.as}): ${diffs.join(",")}  lock=${l?.status}/${l?.bytes}B now=${rec.status}/${rec.bytes}B`);
        fs.writeFileSync(`perf/.snap/NOW-${c.name.replace(/[^\w#.-]/g, "_")}.json`, r.body); }
    }
  }
  if (mode === "record") {
    if (fs.existsSync("perf/contract.lock.json") && !process.env.FORCE_RERECORD) { console.error("lock exists; refusing to re-record"); process.exit(2); }
    fs.writeFileSync("perf/contract.lock.json", JSON.stringify(out, null, 1));
    const byStatus = {}; Object.values(out).forEach((v) => (byStatus[v.status] = (byStatus[v.status] ?? 0) + 1));
    console.log(`recorded ${cases.length} cases`, byStatus);
  } else { console.log(bad ? `FAIL: ${bad}/${cases.length} cases differ` : `PASS: ${cases.length}/${cases.length} cases identical`); process.exit(bad ? 1 : 0); }
}
