import 'dotenv';
import "server-only";
import { z } from "zod";


/** Server env validation. Throws with actionable message instead of failing obscurely at runtime. */
const schema = z.object({
  DATABASE_URL: z.string().url().optional(),
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),
  // Public origin used for auth email links (verification / password reset). Required by those flows.
  SITE_URL: z.string().url().optional(),
  // Bachs HQ — documented names: BACHS_API_KEY (sk_sandbox_/sk_live_), BACHS_WEBHOOK_SECRET (endpoint signing secret, NOT the API key)
  BACHS_API_KEY: z.string().min(1).optional(),
  BACHS_WEBHOOK_SECRET: z.string().min(1).optional(),
  BACHS_PUBLIC_KEY: z.string().optional(), // optional public id shown in admin UI
  CREDENTIALS_ENCRYPTION_KEY: z.string().min(32).optional(), // 32-byte hex/base64 for AES-256-GCM vault credentials
  SMTP_HOST: z.string().min(1).optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z.enum(["true", "false"]).optional(),
  SMTP_USER: z.string().min(1).optional(),
  SMTP_PASS: z.string().min(1).optional(),
  SMTP_FROM: z.string().min(1).optional(),
  ADMIN_BOOTSTRAP_EMAIL: z.string().email().optional(),
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) throw new Error(`Invalid server environment: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
  cached = parsed.data; return cached;
}

export function requireDbUrl(): string {
  const url = env().DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not configured. See .env.example and BACKEND.md.");
  return url;
}

export const isDbConfigured = () => Boolean(process.env.DATABASE_URL);

export const isBachsConfigured = () => Boolean(process.env.BACHS_API_KEY && process.env.BACHS_WEBHOOK_SECRET);
