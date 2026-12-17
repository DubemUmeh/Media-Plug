import { handler, jsonOk, parseBody, notFound, conflict } from "@/lib/http";
import { requireAdmin } from "@/lib/auth/guard";
import { inventorySchema } from "@/lib/validations";
import { getDb } from "@/lib/db";
import { inventoryAccounts } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { encryptSecret } from "@/lib/crypto";
import { audit } from "@/lib/audit";

export const PATCH = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const body = await parseBody(req, inventorySchema.partial());
  const db = getDb();
  const patch: Record<string, unknown> = {};
  if (body.handle) patch.handle = body.handle;
  if (body.followersCount !== undefined) patch.followersCount = body.followersCount;
  if (body.status) patch.status = body.status;
  if (body.specsSummary !== undefined) patch.specsSummary = body.specsSummary;
  if (body.credentials) patch.credentialsEncrypted = encryptSecret(JSON.stringify(body.credentials));
  const [row] = await db.update(inventoryAccounts).set(patch).where(eq(inventoryAccounts.id, id)).returning();
  if (!row) throw notFound("Inventory account");
  await audit(admin.id, admin.email, "inventory.updated", "inventory_account", id, { status: body.status });
  return jsonOk({ id: row.id, status: row.status });
});
export const DELETE = handler(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const db = getDb();
  const [row] = await db.select().from(inventoryAccounts).where(eq(inventoryAccounts.id, id));
  if (!row) throw notFound("Inventory account");
  if (row.status !== "available" && row.status !== "draft") throw conflict("Only unsold, unreserved inventory can be removed.", "NOT_REMOVABLE");
  await db.delete(inventoryAccounts).where(eq(inventoryAccounts.id, id));
  await audit(admin.id, admin.email, "inventory.deleted", "inventory_account", id, {});
  return jsonOk({ ok: true });
});
