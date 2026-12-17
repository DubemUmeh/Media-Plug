import { handler, jsonOk, parseBody, conflict } from "@/lib/http";
import { requireAdmin, requireSuperAdmin } from "@/lib/auth/guard";
import { loadStaff } from "@/lib/services/marketplace.service";
import { provisionAdmin } from "@/lib/auth/admin-auth";
import { getDb } from "@/lib/db";
import { admins as adminsTable } from "@/lib/db/schema";
import { audit } from "@/lib/audit";
import { eq } from "drizzle-orm";
import { z } from "zod";

const createStaffSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(200),
  role: z.enum(["admin", "super_admin"]).default("admin"),
});

export const GET = handler(async () => {
  await requireAdmin();
  return jsonOk(await loadStaff());
});

export const POST = handler(async (req: Request) => {
  const admin = await requireSuperAdmin();
  const body = await parseBody(req, createStaffSchema);
  const email = body.email.toLowerCase();
  const db = getDb();
  const [existing] = await db.select().from(adminsTable).where(eq(adminsTable.email, email)).limit(1);
  if (existing) throw conflict("An administrator with this email already exists. Edit their role instead.");

  // Provisioned directly in the admins domain (hashed by Better Auth crypto);
  // the public admin sign-up endpoint stays disabled.
  const created = await provisionAdmin({
    name: body.name,
    email,
    password: body.password,
    role: body.role,
  });
  await audit(admin.id, admin.email, "staff.invited", "admin", created.id, { role: body.role });

  return jsonOk(await loadStaff(), 201);
});
