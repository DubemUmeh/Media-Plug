import { getAdminAuth } from "@/lib/auth/admin-auth";
import { errorResponse } from "@/lib/http";

/** Admin-domain Better Auth handler (sign-in disabled-signup, sessions, password reset). */
export async function GET(req: Request) { try { return await getAdminAuth().handler(req); } catch (e) { return errorResponse(e); } }
export async function POST(req: Request) { try { return await getAdminAuth().handler(req); } catch (e) { return errorResponse(e); } }
