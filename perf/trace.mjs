// Per-endpoint trace: statements per request and DB ms vs wall ms. Needs pg_stat_statements
// (shared_preload_libraries + CREATE EXTENSION) and `psql` on PATH. Sequential requests, idle server.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
const S = JSON.parse(fs.readFileSync("perf/sessions.json", "utf8")), IDS = JSON.parse(fs.readFileSync("perf/ids.json", "utf8"));
const A = S.customers.find((c) => IDS.orders[c.email]);
const psql = (q) => { const r = spawnSync("psql", [process.env.DATABASE_URL, "-At", "-F", "|", "-c", q], { encoding: "utf8" }); if (r.status) throw new Error(r.stderr); return r.stdout.trim(); };
const T = [
  ["products_list", "/api/shop/products?pageSize=24&page=3"], ["products_list(search)", "/api/shop/products?q=Fashion"], ["product_detail", "/api/shop/products/perf-prod-777"],
  ["categories", "/api/shop/categories"], ["orders_list", "/api/orders", A.cookie], ["order_detail", `/api/orders/${IDS.orders[A.email][0]}`, A.cookie],
  ["wallet", "/api/wallet", A.cookie], ["wallet_tx", "/api/wallet/transactions?page=2&pageSize=20", A.cookie], ["notifications", "/api/notifications", A.cookie],
  ["admin_stats", "/api/admin/stats", S.admin.cookie], ["admin_users", "/api/admin/users", S.admin.cookie], ["admin_orders", "/api/admin/orders", S.admin.cookie],
  ["admin_products", "/api/admin/products?status=published&page=2&pageSize=50", S.admin.cookie], ["admin_inventory", "/api/admin/inventory", S.admin.cookie], ["admin_transactions", "/api/admin/transactions", S.admin.cookie],
];
const N = 10;
console.log("endpoint".padEnd(22) + "stmts/req  db_ms/req  wall_ms/req  other_ms  top statement (calls/req)");
for (const [name, path, cookie] of T) {
  await fetch("http://127.0.0.1:3000" + path, { headers: cookie ? { cookie } : {} }).then((r) => r.text()); // warm
  psql("select pg_stat_statements_reset()");
  const t0 = performance.now();
  for (let i = 0; i < N; i++) await fetch("http://127.0.0.1:3000" + path, { headers: cookie ? { cookie } : {} }).then((r) => r.text());
  const wall = (performance.now() - t0) / N;
  const [calls, ms] = psql("select coalesce(sum(calls),0), coalesce(sum(total_exec_time),0) from pg_stat_statements where query not ilike '%pg_stat_statements%'").split("|").map(Number);
  const top = psql("select calls, round(total_exec_time::numeric,1), left(regexp_replace(query,'\\s+',' ','g'),70) from pg_stat_statements where query not ilike '%pg_stat_statements%' order by total_exec_time desc limit 1").split("|");
  console.log(name.padEnd(22) + String((calls / N).toFixed(0)).padStart(9) + (ms / N).toFixed(1).padStart(11) + wall.toFixed(1).padStart(13) + (wall - ms / N).toFixed(1).padStart(10) + `  ${top[2]} (${(top[0] / N).toFixed(0)}x, ${(top[1] / N).toFixed(1)}ms)`);
}
