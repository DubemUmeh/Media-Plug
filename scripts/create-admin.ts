/* Provision/promote the bootstrap super admin in the ADMINS domain.
   Run: pnpm admin:create (uses ADMIN_BOOTSTRAP_* env). Never touches the users table. */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { provisionAdmin } from "../lib/auth/admin-auth";

async function main() {
  const email = process.env.ADMIN_BOOTSTRAP_EMAIL;
  const password = process.env.ADMIN_BOOTSTRAP_PASSWORD;
  const name = process.env.ADMIN_BOOTSTRAP_NAME ?? "Super Admin";
  if (!email || !password) {
    console.error("Set ADMIN_BOOTSTRAP_EMAIL and ADMIN_BOOTSTRAP_PASSWORD.");
    process.exit(1);
  }
  const admin = await provisionAdmin({
    name,
    email: email.toLowerCase(),
    password,
    role: "super_admin",
  });
  console.log("Super admin ready:", admin.email);
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
