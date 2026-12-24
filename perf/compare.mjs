// usage: node perf/compare.mjs <base-prefix> <head-prefix> [--fail-on-regress]
// e.g.   node perf/compare.mjs perf/results/baseline perf/results/after
// Each prefix is matched against perf/results/<prefix>-<n>.json (one or more runs). With 2+ base runs, the gap
// between them is the noise floor. A regression/improvement only counts if it is > 5% AND > noise floor.
import fs from "node:fs";
import path from "node:path";
const [basePre, headPre] = process.argv.slice(2, 4);
const fail = process.argv.includes("--fail-on-regress");
const load = (pre) => fs.readdirSync(path.dirname(pre)).filter((f) => f.startsWith(path.basename(pre) + "-") && f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(path.dirname(pre), f), "utf8")));
const B = load(basePre), H = load(headPre);
if (!B.length || !H.length) { console.error("no result files found"); process.exit(2); }
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const MIN_N = 30; // p99 from fewer samples is informational only
const names = ["ALL", ...Object.keys(B[0].endpoints)];
const get = (R, n, k) => R.map((r) => (n === "ALL" ? r.all : r.endpoints[n])?.[k]).filter((v) => v !== undefined);
const f = (x) => x.toFixed(1).padStart(8);
let regress = 0, rows = [];
console.log(`${"endpoint".padEnd(20)}  p99 base   p99 head   noise  verdict      p50 b->h        p95 b->h        n(head)`);
for (const n of names) {
  const b99 = get(B, n, "p99"), h99 = get(H, n, "p99"), nHead = mean(get(H, n, "n"));
  const noise = b99.length > 1 ? Math.max(...b99) - Math.min(...b99) : 0;
  const bm = mean(b99), hm = mean(h99), d = hm - bm;
  let v = "same";
  if (nHead < MIN_N) v = "n/a (n<30)"; else if (Math.abs(d) > 0.05 * bm && Math.abs(d) > noise) v = d < 0 ? "FASTER" : "SLOWER";
  if (v === "SLOWER") regress++;
  console.log(`${n.padEnd(20)}${f(bm)}${f(hm)}${f(noise)}  ${v.padEnd(11)} ${mean(get(B, n, "p50")).toFixed(1)}->${mean(get(H, n, "p50")).toFixed(1)}`.padEnd(104) + `${mean(get(B, n, "p95")).toFixed(0)}->${mean(get(H, n, "p95")).toFixed(0)}`.padEnd(14) + Math.round(nHead));
  rows.push({ n, bm, hm, noise, v });
}
const mism = H.reduce((a, r) => a + r.contract.mismatch, 0), chk = H.reduce((a, r) => a + r.contract.checked, 0);
console.log(`\ncontract under load (head): ${chk - mism}/${chk} identical; dropped iterations head: ${H.reduce((a, r) => a + r.dropped, 0)}`);
if (fail && (regress || mism)) { console.error(`FAIL: ${regress} endpoint(s) regressed beyond the noise floor, ${mism} contract mismatches`); process.exit(1); }
