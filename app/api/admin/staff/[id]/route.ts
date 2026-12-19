import { handler, jsonOk, parseBody, badRequest, conflict } from "@/lib/http";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { getDb } from "@/lib/db";
import { admins as adminsTable } from "@/lib/db/schema";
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
