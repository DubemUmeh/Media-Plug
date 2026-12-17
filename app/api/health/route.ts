import { jsonOk } from "@/lib/http";
import { isDbConfigured, isBachsConfigured } from "@/lib/env";
export function GET() { return jsonOk({ status: "ok", databaseConfigured: isDbConfigured(), bachsConfigured: isBachsConfigured() }); }
