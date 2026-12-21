#!/usr/bin/env bash
# Starts `next start` on :3000, waits for it, runs "$@", then stops the server. Set PERF_START_PG=1 to also start a local Postgres service.
command -v pg_isready >/dev/null && ! pg_isready -q && [ "${PERF_START_PG:-0}" = 1 ] && { service postgresql start >/dev/null 2>&1; for i in $(seq 1 30); do pg_isready -q && break; sleep 0.5; done; }
cd "$(dirname "$0")/.." && { [ -f .env.local ] && set -a && . ./.env.local && set +a; }
export NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
./node_modules/.bin/next start -p 3000 > /tmp/next.log 2>&1 &
SP=$!
for i in $(seq 1 60); do curl -sf http://127.0.0.1:3000/api/health >/dev/null && break; sleep 0.5; done
# warm: connections, route compilation, JIT
for p in /api/health /api/shop/categories "/api/shop/products?pageSize=24" /api/shop/products/perf-prod-1; do curl -s -o /dev/null http://127.0.0.1:3000$p; done
"$@"; RC=$?
kill $SP 2>/dev/null; wait $SP 2>/dev/null
exit $RC
