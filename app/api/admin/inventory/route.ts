import { handler, jsonOk, parseBody } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { inventorySchema } from "@/lib/validations";
import { getDb } from "@/lib/db";
import { inventoryAccounts, products } from "@/lib/db/schema";
import { eq, desc, inArray } from "drizzle-orm";
import { encryptSecret, newId, decryptSecret } from "@/lib/crypto";
import { toInventory } from "@/lib/services/marketplace.service";
import { audit } from "@/lib/audit";

export const GET = handler(async () => {
  await requireAdmin();
  const db = getDb();
  const rows = await db.select().from(inventoryAccounts).orderBy(desc(inventoryAccounts.addedAt)).limit(200);
  if (rows.length === 0) return jsonOk([]);
  // One lookup for all products instead of one query per inventory row (N+1).
  const prods = await db.select({ id: products.id, title: products.title, platform: products.platform }).from(products).where(inArray(products.id, [...new Set(rows.map((r) => r.productId))]));
  const productById = new Map(prods.map((p) => [p.id, p]));
  const out = rows.map((r) => {
    const p = productById.get(r.productId);
    const inv = toInventory(r, p?.title ?? "", true);
    inv.platform = (p?.platform ?? inv.platform) as never;
    return inv;
  });
  return jsonOk(out);
});
export const POST = handler(async (req: Request) => {
  const admin = await requireAdmin();
  const body = await parseBody(req, inventorySchema);
  const db = getDb(); const id = newId("inv");
  const [row] = await db.insert(inventoryAccounts).values({
    id, productId: body.productId, handle: body.handle, followersCount: body.followersCount,
    accountAgeYear: body.accountAgeYear ?? null, country: body.country ?? null, ogeIncluded: body.ogeIncluded,
    status: body.status ?? "draft", specsSummary: body.specsSummary,
    credentialsEncrypted: encryptSecret(JSON.stringify(body.credentials)),
  }).returning();
  void decryptSecret;
  await audit(admin.id, admin.email, "inventory.created", "inventory_account", id, { handle: body.handle });
  const [p] = await db.select({ title: products.title, platform: products.platform }).from(products).where(eq(products.id, body.productId));
  const inv = toInventory(row, p?.title ?? "", true); inv.platform = (p?.platform ?? inv.platform) as never;
  return jsonOk(inv, 201);
});
