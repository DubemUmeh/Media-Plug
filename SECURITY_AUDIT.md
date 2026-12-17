# Security Audit — backend implementation (focused diff review)

Scope: all new backend code (`lib/auth`, `lib/db`, `lib/wallet`, `lib/payments`, `lib/services`,
`app/api/**`, new hooks/providers, rewired auth/store call sites), reviewed per the Cloudflare
Security Audit Skill (guidance/focused-review mode: trust boundaries, concrete principal→resource paths).
A full 68-agent unit review was scoped by `advise.cjs` (23 units) but not run; deployment-specific
facts remain `needs_validation` below. **An audit pass is not proof of security.**

## Fixed during review
1. **Demo fallback default (high, fixed)** — mock sign-in/purchase paths were enabled unless
   `NEXT_PUBLIC_DEMO_FALLBACK=false`. Now enabled only when explicitly `"true"`; deployed envs default off.
2. **Broken admin product-delete query (fixed)** — rewritten against `order_items.productId` with the
   orders-exist guard.
3. **Settings mass-assignment (medium, fixed)** — super-admin settings PATCH now allowlists sections
   (`general/payments/notifications/maintenance`) and strips secret-looking keys; secrets exist only in env.
4. **Self-purchase (low, fixed)** — checkout rejects buying your own listing (`SELF_PURCHASE`).
5. **Deposit status route ignored `:id` (fixed)** — now resolves by id/paymentRef, scoped to the owner,
   re-verifies with Bachs, credits only on confirmed amount+currency.
6. Explicit `any` types in new webhook/deposit code removed (typecheck+lint clean for new files).

## Verified controls (source-traced)
- Every `/api/admin/*` route: `requireAdmin` (wallets POST/refunds/audit-logs/settings PATCH: `requireSuperAdmin`).
  Public exceptions are intentional: `GET /api/shop/*` (published only for non-admins), `/api/health` (booleans only), webhook (signature-verified).
- Verification guard is server-side on checkout/purchase/deposit (`403 VERIFICATION_REQUIRED`); hiding UI is not relied on.
- Ownership: order detail/wallet/notifications scoped to session user; credentials returned only if delivered + (owner|admin); shop APIs never return credentials.
- Roles come from the server session (Better Auth admin plugin); client-supplied role/balance/price fields are ignored (Zod schemas + DB re-reads).
- Wallet: `FOR UPDATE` lock, no-negative check, unique idempotency keys on transactions/ledger/payments/refunds/orders, webhook dedup on provider event id.
- Bachs: secret key server-only, webhook verified on raw body via SDK (`constructEvent`, 300s tolerance), amount/currency/reference re-checked, no credit from redirects.
- Zod validation on all mutating routes; pagination capped; rate limits on auth-adjacent/financial endpoints (in-process — see below).
- Audit logs written for verification decisions, wallet adjustments, refunds, suspensions, settings; no passwords/tokens/documents logged.

## needs_validation (owner/deployment facts required)
- Real `DATABASE_URL`, `BETTER_AUTH_SECRET` (≥32 chars), `BACHS_API_KEY`/`BACHS_WEBHOOK_SECRET`, TLS termination, and secure-cookie deployment — cannot be confirmed from source.
- Multi-instance rate limiting needs Redis/Upstash (current limiter is per-instance).
- KYC document upload must terminate in private object storage with AV scanning; only keys/mime/size reach the DB today.
- Dependency advisories (OSV check) not run — run `pnpm audit` in CI.
- Pre-existing lint errors remain in untouched files (`hooks/use-mobile.ts`, dashboard orders page, store effect) — not introduced here, tracked separately.
