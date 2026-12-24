# PERF.md — API performance pass

Goal: make the hot endpoints much faster **without changing what they return**. Scored by p95/p99, never averages.

## Result

All numbers are from `perf/load.js` (k6, fixed arrival rate **20 req/s for 70 s**, production build, mixed traffic across 14 endpoints,
4k products / 16.5k inventory units / 1.5k users / 14k orders / 28k wallet transactions). Two runs each; "before" is the unmodified code.
Responses are unchanged: the contract lock (78 cases: status, headers, body hash, other-user, no-auth, bad-input) passed **78/78 after every fix**,
and **536/536 hash checks under load** passed in the final runs. The project's tests pass (42/42).

| Endpoint | n/run | p50 before → after (ms) | p95 before → after (ms) | p99 before → after (ms), run 1 / run 2 |
|---|---|---|---|---|
| **all endpoints together** | 1401 | 19.0 → 9.9 | 1165 → 24.9 | 4664 / 2252 → 42.3 / 39.8 |
| products_list | 472 | 17.8 → 11.0 | 67.1 → 30.2 | 107 / 94.1 → 45.5 / 46.2 |
| product_detail | 295 | 11.8 → 6.4 | 62.1 → 11.1 | 119 / 46.4 → 28.1 / 15.9 |
| categories | 97 | 11.1 → 6.9 | 41.3 → 10.8 | 85.0 / 31.3 → 16.2 / 11.3 |
| orders_list | 100 | 1011 → 17.1 | 3598 → 27.1 | 5485 / 2518 → 40.5 / 33.2 |
| order_detail | 67 | 26.6 → 11.9 | 122 → 20.8 | 218 / 111 → 51.3 / 23.4 |
| wallet | 134 | 20.7 → 10.2 | 115 → 20.2 | 197 / 75.0 → 34.1 / 76.0 |
| wallet_tx | 50 | 15.6 → 7.3 | 59.1 → 13.5 | 81.3 / 56.3 → 18.0 / 18.6 |
| notifications | 109 | 19.2 → 9.5 | 65.2 → 13.9 | 114 / 57.8 → 21.0 / 23.3 |
| admin_stats † | 19 | 36.1 → 18.5 | 76.6 → 27.1 | 112 / 45.7 → 51.9 / 26.3 |
| admin_users † | 11 | 870 → 18.3 | 3186 → 29.3 | 4758 / 1767 → 39.1 / 26.2 |
| admin_orders † | 13 | 2166 → 20.7 | 5496 → 33.8 | 8042 / 3317 → 46.9 / 28.9 |
| admin_products † | 10 | 38.5 → 12.9 | 67.0 → 20.0 | 93.4 / 53.0 → 20.1 / 23.5 |
| admin_inventory † | 12 | 568 → 17.1 | 1800 → 28.8 | 2811 / 1241 → 21.1 / 37.5 |
| admin_transactions † | 12 | 235 → 12.8 | 1519 → 22.4 | 1899 / 1161 → 21.0 / 27.7 |

† Admin endpoints are rare in the traffic mix (n < 30 per run), so their p99 is **indicative only**. They are backed by the statement-count trace below.

**Noise floor.** The gap between the two baseline runs is large (all-endpoints p99 4,664 vs 2,252 ms) because the old N+1 endpoints saturate this 1-vCPU box and queueing
inflates everything. After the fixes the two runs differ by about 2.5 ms (42.3 vs 39.8). Verdicts use *change > 5% and > noise floor* (`node perf/compare.mjs perf/results/baseline perf/results/after`).
Several public endpoints improved by less than the (large) baseline noise, so they are reported as improved in the table but are **not** claimed as verified wins; the verified wins are the N+1 endpoints and the all-endpoints tail.

## Where each endpoint's time went (single idle request, `perf/trace.mjs`)

| Endpoint | statements/request before → after | wall ms/request before → after | where the time was |
|---|---|---|---|
| GET /api/orders | 302 → 5 | 394 → 22 | 100× `order_status_history` lookup (seq scan, ~2 ms each = 195 ms) + 300 round trips |
| GET /api/admin/orders | 601 → 4 | 694 → 28 | same, ×200 orders (444 ms in the DB) |
| GET /api/admin/users | 801 → 3 | 264 → 28 | 4 aggregate queries per customer; DB only 16 ms, the rest was round-trip overhead |
| GET /api/admin/inventory | 201 → 2 | 99 → 21 | one product lookup per row |
| GET /api/admin/transactions | 201 → 2 | 60 → 14 | one user lookup per row |
| everything else | unchanged | unchanged | 2–11 statements, DB time ≤ 7 ms; the rest is framework + round trips |

## Kept fixes (predicted vs. actual)

Each was applied alone, then re-measured with the contract lock (also under load). Each was kept because p99 improved by far more than 5% and the noise floor, and nothing else got worse.

| # | Change | Predicted | Actual (p99 under load) |
|---|---|---|---|
| 1 | `loadOrders`: batch items / history / users with `inArray` instead of 3 queries per order (`lib/services/marketplace.service.ts`) | /api/orders < 150 ms (from 2.5–5.5 s); admin orders ≈ 40 ms | /api/orders 65 ms; admin orders 41.6 ms; all-endpoints 179 ms |
| 2 | `loadCustomers`: two grouped queries instead of 4 per customer | admin users ≈ 30 ms | 48.5 ms (from 1.8–4.8 s); all-endpoints 79 ms |
| 3 | `GET /api/admin/transactions`: one user lookup for all rows | ≈ 8 ms idle | 21 ms (from 1.2–1.9 s) |
| 4 | `GET /api/admin/inventory`: one product lookup for all rows | ≈ 60 ms idle (decrypt cost) | 26 ms; decrypting 200 credentials is cheaper than I predicted |

Prediction for #4 was too pessimistic and #1 was right on; none was far enough off to need a new trace.

## Needs your decision (nothing below was changed)

Pre-approved: everything on the structural list except Redis. Per the rules of this pass, **migrations, new timeouts/retries and caching with staleness** wait for an explicit yes.

| Item | Expected gain | Notes |
|---|---|---|
| Index on `order_status_history(order_id)` (migration) | /api/orders and admin orders ≈ −4 to −5 ms DB each, growing with history size | now only 1 query per request, but it is a seq scan over every history row |
| `pg_trgm` GIN indexes on `products.title` / `description` (migration) | `?q=` search: DB time 30–57 ms at 4k products, grows linearly with the catalogue → < 5 ms | `ilike '%q%'` cannot use a btree |
| Index `products(status, created_at desc)` (migration) | default product list sort; negligible at 4k rows, matters beyond ~50k | |
| In-process cache for `GET /api/shop/categories` (60 s, invalidate on admin category write) | ≈ −4 ms | recommended; categories change rarely |
| Caching product **lists / detail** | not recommended | each listing is a single-unit account: a stale "available" costs a lost sale and an angry buyer. If wanted, ≤ 10 s and never for stock. |
| Merge the repeated `profiles` reads per request (`getSessionUser` + `requireVerified` + `getVerificationStatus`; wallet does it 3×) | ≈ 2–3 ms | **below the noise floor here, so not applied.** Worth doing when the DB is remote, where each round trip costs 10–50 ms. |
| `getAreaActor` checks the admin session first for every customer call without an `x-mp-area` header | one session lookup saved | have the customer app always send `x-mp-area: customer` |
| Edge/CDN caching, read replicas, multi-region, HTTP/3, load shedding, hedged requests, runtime upgrade | not measurable on one box | listed for completeness; the first two only make sense once the DB is not local |

## API design changes recommended but NOT made (they change responses)

- `GET /api/shop/products` accepts `minFollowers`, `availability` and `sort=followers_desc` but `listProducts` ignores them. Fixing it is a bug fix that changes results.
- `GET /api/orders` returns up to 100 full orders with timelines and no pagination; `/api/admin/orders|users|inventory|transactions` return a fixed 200 rows. Pagination, field selection and smaller default pages would cut bytes and time.
- `GET /api/admin/users?q=` loads 200 customers then filters in JS; filter in SQL instead.
- `GET /api/wallet` runs an `INSERT … ON CONFLICT DO NOTHING` on every read (`ensureWallet`). Create the wallet at sign-up.
- Product detail, shop list and categories fetch counts and stock in separate round trips; a single-query listing endpoint would be faster.

## Caveats on these measurements

- One vCPU shared by Next.js, Postgres and k6, synthetic data, local database (≈0.1 ms round trips). Absolute numbers will differ in production; the *shape* (statements per request) will not.
- Built with Turbopack; Google Fonts were mocked offline for the benchmark build only (no source change).
- Customer sessions use Better Auth's 5-minute cookie cache, as in production; fresh sessions are minted before every run.
- `order_status_history` rows for one order are returned ordered by `created_at` only (as before). If two rows have an identical timestamp their relative order was and still is unspecified.
- The first two contract recordings were discarded and redone *before any code change*: the first recorded 500s because the sandbox's Postgres had stopped, the second recorded 401s because my sessions carried dev-mode cookie names (production uses `__Secure-` names). The lock was never re-recorded after a code change.

## Reproduce

```bash
pnpm db:migrate && pnpm db:seed
psql "$DATABASE_URL" -f perf/seed-load.sql && bash perf/gen-ids.sh        # synthetic load data (test DB only!)
pnpm build
bash perf/with-server.sh bash -c 'npx tsx --conditions=react-server perf/make-sessions.ts && node perf/contract.mjs record'   # once, on the base commit
bash perf/with-server.sh bash perf/bench.sh <label> 20 70s 2                    # load test (needs k6); checks the lock at the end
node perf/compare.mjs perf/results/<base-label> perf/results/<head-label> --fail-on-regress
```

`bash perf/ci.sh` runs the same thing as a base-vs-head gate on one database: it fails if any response changes or any endpoint's p99 regresses beyond 5% and the noise floor.
A ready-made GitHub Actions workflow is in `perf/perf-gate.workflow.yml`. It is **not installed**: the integration that opened this PR cannot create files under `.github/workflows`,
so copy it there yourself (`mkdir -p .github/workflows && git mv perf/perf-gate.workflow.yml .github/workflows/perf.yml`). **It has not run on GitHub yet and is set to `continue-on-error`**
(non-blocking). Watch the first runs, check the noise floor on GitHub's runners, then remove that line to make it required.
Never run these scripts against production: `perf/seed-load.sql` inserts thousands of rows.
