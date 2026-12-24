#!/usr/bin/env bash
# CI perf gate. Builds BASE_REF and HEAD against one seeded Postgres, records the contract lock on BASE,
# then fails if HEAD's responses differ from BASE or any endpoint's p99 regresses by >5% AND >noise floor.
# Needs: DATABASE_URL + .env.local (see perf/perf-gate.workflow.yml), psql, k6, pnpm.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); cd "$ROOT"
BASE_REF=${BASE_REF:-origin/main}; BASE_DIR=${BASE_DIR:-/tmp/perf-base}; RATE=${RATE:-20}; DUR=${DUR:-70s}
set -a; . ./.env.local; set +a

echo "== seed =="
pnpm install --frozen-lockfile >/dev/null
pnpm db:migrate >/dev/null; pnpm db:seed >/dev/null
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f perf/seed-load.sql; bash perf/gen-ids.sh

echo "== base ($BASE_REF) =="
git worktree add -f "$BASE_DIR" "$BASE_REF" >/dev/null
rm -rf "$BASE_DIR/perf"; cp -r perf "$BASE_DIR/perf"; cp .env.local "$BASE_DIR/.env.local"; rm -f "$BASE_DIR"/perf/contract.lock.json
(cd "$BASE_DIR" && pnpm install --frozen-lockfile >/dev/null && pnpm build >/dev/null)
(cd "$BASE_DIR" && bash perf/with-server.sh bash -c 'npx tsx --conditions=react-server perf/make-sessions.ts >/dev/null && node perf/contract.mjs record && bash perf/bench.sh base "$0" "$1" 2' "$RATE" "$DUR")
mkdir -p perf/results; cp "$BASE_DIR"/perf/results/base-*.json perf/results/; cp "$BASE_DIR"/perf/contract.lock.json perf/contract.lock.json

echo "== head =="
pnpm build >/dev/null
bash perf/with-server.sh bash perf/bench.sh head "$RATE" "$DUR" 2     # bench.sh also runs the contract check, which fails the job on any difference
node perf/compare.mjs perf/results/base perf/results/head --fail-on-regress
