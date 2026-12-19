import { handler, jsonOk, parseBody, badRequest, conflict, forbidden, notFound } from "@/lib/http";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import { admins as adminsTable, adminAccounts, adminSessions } from "@/lib/db/schema";
import { audit } from "@/lib/audit";
import { eq } from "drizzle-orm";
import { z } from "zod";

const schema = z.object({
  role: z.enum(["admin", "super_admin"]).optional(),
  disabled: z.boolean().optional(),
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().max(254).optional(),
});

/** Edit an administrator's role/access in the admins domain (super admins only). */
export const PATCH = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireSuperAdmin();
  const { id } = await ctx.params;
  if (id === admin.id) throw badRequest("You cannot modify your own admin access here.");
  const body = await parseBody(req, schema);
  const db = getDb();
  const email = body.email?.toLowerCase();
  if (email) {
    const [clash] = await db
      .select({ id: adminsTable.id })
      .from(adminsTable)
      .where(eq(adminsTable.email, email))
      .limit(1);
    if (clash && clash.id !== id) {
      throw conflict("An administrator with this email already exists.");
    }
  }
  await db
    .update(adminsTable)
    .set({
      ...(body.role !== undefined ? { role: body.role } : {}),
      ...(body.disabled !== undefined ? { disabled: body.disabled } : {}),
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(email !== undefined ? { email } : {}),
      updatedAt: new Date(),
    })
    .where(eq(adminsTable.id, id));
  await audit(admin.id, admin.email, "staff.access_updated", "admin", id, {
    role: body.role,
    disabled: body.disabled,
    name: body.name,
    email,
  });
  return jsonOk({ ok: true });
});

/**
 * Delete one administrator (super admins only). Super Admin identities are
 * never deletable here (the UI also excludes them), and nobody can delete
 * their own account. Credential accounts and sessions are removed with it.
 */
export const DELETE = handler(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const actor = await requireSuperAdmin();
  const { id } = await ctx.params;
  if (id === actor.id) throw badRequest("You cannot delete your own admin account.");
  const db = getDb();
  const [target] = await db.select().from(adminsTable).where(eq(adminsTable.id, id)).limit(1);
  if (!target) throw notFound("Administrator");
  if (target.role === "super_admin") throw forbidden("Super administrators cannot be deleted here.");
  await db.transaction(async (tx) => {
    await tx.delete(adminAccounts).where(eq(adminAccounts.userId, id));
    await tx.delete(adminSessions).where(eq(adminSessions.userId, id));
    await tx.delete(adminsTable).where(eq(adminsTable.id, id));
  });
  await audit(actor.id, actor.email, "staff.deleted", "admin", id, { role: target.role, email: target.email });
  return jsonOk({ ok: true, deleted: id });
});
