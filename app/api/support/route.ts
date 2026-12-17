import { handler, jsonOk, parseBody } from "@/lib/http";
import { requireAuth } from "@/lib/auth/guard";
import { supportTicketSchema } from "@/lib/validations";
import { getDb } from "@/lib/db";
import { supportTickets } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { newId } from "@/lib/crypto";
export const GET = handler(async () => {
  const user = await requireAuth(); const db = getDb();
  const rows = await db.select().from(supportTickets).where(eq(supportTickets.userId, user.id)).orderBy(desc(supportTickets.createdAt)).limit(50);
  return jsonOk(rows);
});
export const POST = handler(async (req: Request) => {
  const user = await requireAuth();
  const body = await parseBody(req, supportTicketSchema);
  const db = getDb(); const id = newId("tkt");
  await db.insert(supportTickets).values({ id, userId: user.id, ...body });
  return jsonOk({ id, status: "open" }, 201);
});
