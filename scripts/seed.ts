/* Seed catalog + demo users from lib/marketplace/data.ts into PostgreSQL.
   Run: pnpm db:seed  (after DATABASE_URL set + migrations applied).

   Users: every INITIAL_CUSTOMERS / INITIAL_STAFF entry is created (idempotently)
   through Better Auth's signUpEmail, so passwords are scrypt-hashed by Better
   Auth and stored in the `account` table — plaintext is never written to the DB.
   Default seed password: SEED_USER_PASSWORD env, falling back to "1234@abc5"
   (dev/demo only — change it outside local development). */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { eq } from "drizzle-orm";
import { getDb } from "../lib/db";
import { getAuth } from "../lib/auth/auth";
import { provisionAdmin } from "../lib/auth/admin-auth";
import {
  platforms,
  categories,
  products,
  inventoryAccounts,
  user,
  profiles,
  wallets,
} from "../lib/db/schema";
import type { DbUser } from "../lib/db/types";
import {
  INITIAL_PLATFORMS,
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_INVENTORY,
  INITIAL_CUSTOMERS,
  INITIAL_STAFF,
} from "../lib/marketplace/data";
import { encryptSecret, centsFromDollars } from "../lib/crypto";

const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? "1234@abc5";

type SignUpEmail = (args: {
  body: { name: string; email: string; password: string };
}) => Promise<unknown>;

async function ensureUser(
  name: string,
  emailInput: string
): Promise<DbUser> {
  const db = getDb();
  // Better Auth normalizes emails to lowercase on sign-up — match that here.
  const email = emailInput.toLowerCase();
  const [existing] = await db.select().from(user).where(eq(user.email, email));
  if (!existing) {
    // Server-side sign-up via Better Auth API — password is hashed by Better Auth.
    const signUpEmail = (
      getAuth().api as unknown as { signUpEmail: SignUpEmail }
    ).signUpEmail;
    await signUpEmail({ body: { name, email, password: SEED_PASSWORD } });
    console.log("Seeded user:", email);
  }
  await db
    .update(user)
    .set({ emailVerified: true })
    .where(eq(user.email, email));
  const [row] = await db.select().from(user).where(eq(user.email, email));
  if (!row) throw new Error(`Seed user vanished after creation: ${email}`);
  return row;
}

async function seedUsers() {
  const db = getDb();

  for (const customer of INITIAL_CUSTOMERS) {
    const dbUser = await ensureUser(customer.name, customer.email);
    // Profile hook already inserted a row on sign-up; upsert the demo fields.
    await db
      .insert(profiles)
      .values({
        userId: dbUser.id,
        phone: customer.phone || null,
        country: customer.country,
        verificationStatus: "verified",
      })
      .onConflictDoUpdate({
        target: profiles.userId,
        set: {
          phone: customer.phone || null,
          country: customer.country,
          verificationStatus: "verified",
        },
      });
    await db
      .insert(wallets)
      .values({
        id: `wal_seed_${customer.id}`,
        userId: dbUser.id,
        availableCents: centsFromDollars(customer.walletBalance),
      })
      .onConflictDoUpdate({
        target: wallets.userId,
        set: { availableCents: centsFromDollars(customer.walletBalance) },
      });
  }

  // Admins live in the separate admins domain — never as users with a role.
  // Clean up any legacy BA user rows for staff emails (previous architecture),
  // then provision real admin identities (hashed via Better Auth crypto).
  for (const staff of INITIAL_STAFF) {
    const email = staff.email.toLowerCase();
    try {
      await db.delete(user).where(eq(user.email, email));
    } catch (e) {
      console.warn(`Could not remove legacy user row for ${email} (may own orders):`, e instanceof Error ? e.message : e);
    }
    await provisionAdmin({
      name: staff.name,
      email,
      password: SEED_PASSWORD,
      role: staff.role === "Super Admin" ? "super_admin" : "admin",
    });
    console.log("Seeded admin:", email);
  }
}

async function main() {
  const db = getDb();
  for (const p of INITIAL_PLATFORMS) await db.insert(platforms).values({ id: p.id, name: p.name, active: p.active }).onConflictDoUpdate({ target: platforms.id, set: { name: p.name, active: p.active } });
  for (const c of INITIAL_CATEGORIES) await db.insert(categories).values({ id: c.id, name: c.name, slug: c.slug, description: c.description, active: c.active }).onConflictDoUpdate({ target: categories.id, set: { name: c.name, slug: c.slug, description: c.description, active: c.active } });
  for (const p of INITIAL_PRODUCTS) await db.insert(products).values({
    id: p.id, title: p.title, platform: p.platform, categoryId: p.categoryId, description: p.description,
    priceCents: centsFromDollars(p.price), status: p.status, stockCount: 50, specs: { ...p.specs },
  }).onConflictDoUpdate({ target: products.id, set: { title: p.title, priceCents: centsFromDollars(p.price), status: p.status, stockCount: 50 } });
  for (const inv of INITIAL_INVENTORY) {
    const status = inv.status === "sold" ? "available" : inv.status; // seed unsold vault copies as available; sold demo units excluded from sale via available only
    if (inv.status === "sold") continue; // demo sold units belong to demo orders; do not resell
    await db.insert(inventoryAccounts).values({
      id: inv.id, productId: inv.productId, handle: inv.handle, followersCount: inv.followersCount,
      accountAgeYear: inv.accountAgeYear, country: inv.country, ogeIncluded: inv.ogeIncluded,
      status, specsSummary: inv.specsSummary, credentialsEncrypted: encryptSecret(JSON.stringify(inv.credentials)),
    }).onConflictDoNothing();
  }
  // Top up inventory to 50 units per product so shop pagination/stock counts are testable.
  const existingUnits = await db
    .select({ productId: inventoryAccounts.productId })
    .from(inventoryAccounts);
  const unitsByProduct = new Map<string, number>();
  for (const u of existingUnits) {
    unitsByProduct.set(u.productId, (unitsByProduct.get(u.productId) ?? 0) + 1);
  }
  const parseFollowers = (raw: string) => {
    const m = raw.replace(/,/g, "").match(/([\d.]+)\s*([KkMm])?/);
    if (!m) return 0;
    const base = parseFloat(m[1]);
    return Math.round(base * (m[2]?.toLowerCase() === "m" ? 1_000_000 : m[2] ? 1_000 : 1));
  };
  for (const p of INITIAL_PRODUCTS) {
    const have = unitsByProduct.get(p.id) ?? 0;
    const short = p.id.replace(/^prod-/, "");
    for (let i = have + 1; i <= 50; i++) {
      const handle = `@seed_${short}_${i}`;
      await db.insert(inventoryAccounts).values({
        id: `inv-seed-${short}-${i}`,
        productId: p.id,
        handle,
        followersCount: parseFollowers(p.specs.followers),
        accountAgeYear: (() => { const y = parseInt(p.specs.accountAge, 10); return Number.isFinite(y) ? y : null; })(),
        country: p.specs.country || null,
        ogeIncluded: p.specs.originalEmail,
        status: "available",
        specsSummary: `${p.specs.niche} · ${p.specs.followers} followers`,
        credentialsEncrypted: encryptSecret(JSON.stringify({
          username: handle, loginEmail: "", password: "SeedUnit#50!",
          originalEmail: "", originalEmailPassword: "", twoFactorBackupCodes: [],
          recoveryNotes: "Seed-generated unit (50 per product).",
        })),
      }).onConflictDoNothing();
    }
  }
  await seedUsers();
  console.log("Seed complete.");
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
