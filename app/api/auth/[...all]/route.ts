import { getAuth } from "@/lib/auth/auth";
import { errorResponse } from "@/lib/http";

export async function GET(req: Request) { try { return await getAuth().handler(req); } catch (e) { return errorResponse(e); } }
export async function POST(req: Request) { try { return await getAuth().handler(req); } catch (e) { return errorResponse(e); } }
