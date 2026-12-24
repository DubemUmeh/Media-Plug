#!/usr/bin/env bash
# usage: bash perf/bench.sh <label> [RATE] [DURATION] [runs]   (fresh sessions each time; the server cookie cache lasts 5 min)
L=${1:?label}; RATE=${2:-20}; DUR=${3:-70s}; RUNS=${4:-2}
cd "$(dirname "$0")/.."
npx tsx --conditions=react-server perf/make-sessions.ts >/dev/null 2>&1 || { echo "session gen failed"; exit 1; }
for i in $(seq 1 $RUNS); do
  k6 run -q --no-usage-report -e RATE=$RATE -e DURATION=$DUR -e OUT=perf/results/$L-$i.json perf/load.js 2>&1 | grep -v '^time=' | sed "s/^/[$L run $i] /"
done
node perf/contract.mjs check
