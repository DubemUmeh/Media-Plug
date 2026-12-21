/* Benchmark helper: signs seeded users in via Better Auth's server API (no HTTP rate limit)
   and writes ready-to-use Cookie headers for k6. Test DB only. */
import { config } from "dotenv";
config({ path: ".env.local" });
import { writeFileSync } from "node:fs";
import { getAuth } from "../lib/auth/auth";
import { getAdminAuth } from "../lib/auth/admin-auth";

const PASSWORD = process.env.SEED_USER_PASSWORD ?? "1234@abc5";
type SignIn = (a: { body: { email: string; password: string }; asResponse: true }) => Promise<Response>;

function cookieHeader(res: Response) {
  return res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
}
async function main() {
  const customers = [];
  for (const email of ["amara@mediaplugs.io", "marcus.vance@studio9.co", "elena@northstar.media", "dkofi@accregrowth.com", "sofia@nordicpulse.se"]) {
    const res = await (getAuth().api as unknown as { signInEmail: SignIn }).signInEmail({ body: { email, password: PASSWORD }, asResponse: true });
    customers.push({ email, cookie: cookieHeader(res) });
  }
  const ares = await (getAdminAuth().api as unknown as { signInEmail: SignIn }).signInEmail({ body: { email: "admin@mediaplugs.io", password: PASSWORD }, asResponse: true });
  writeFileSync("perf/sessions.json", JSON.stringify({ customers, admin: { email: "admin@mediaplugs.io", cookie: cookieHeader(ares) } }, null, 1));
  console.log("cookies:", customers.map((c) => c.cookie.split(";").length), "admin:", cookieHeader(ares).split(";").length);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
