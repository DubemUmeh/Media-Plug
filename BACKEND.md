# Media Plug — Backend Architecture

Next.js App Router backend inside the existing app. Frontend designs/pages are unchanged except
call sites now `await` backend actions and auth pages call Better Auth.

## Stack
Better Auth (email/password, admin plugin roles `user|admin|super_admin`) · PostgreSQL + Drizzle ORM ·
TanStack Query (`providers/query-provider.tsx`, `hooks/queries`, `hooks/mutations`) ·
Zustand cart (client-only, never trusted) · Zod validation · Bachs HQ (`@bachs/sdk`) · Vitest.

## Layout
- `lib/db/schema.ts` — BA core tables (`user, session, account, verification`) + profiles/verification,
  platforms/categories/products, `inventory_accounts` (credentials AES-256-GCM encrypted),
  wallets + `wallet_transactions` + immutable `ledger_entries`, orders/items/history/refunds,
  payments + `webhook_events`, notifications, audit_logs, support, settings. Migrations: `drizzle/`.
- `lib/auth/` — Better Auth server (`auth.ts`), client (`auth-client.ts`), guards (`guard.ts`:
  `requireAuth`, `requireAdmin`, `requireSuperAdmin`, `requireVerified`).
- `lib/wallet/wallet.service.ts` — ledger posting inside DB transactions with `SELECT … FOR UPDATE`,
  idempotency keys, no-negative-balance, cached balance reconciled against ledger.
- `lib/services/checkout.service.ts` — atomic checkout (lock inventory, server prices, snapshot items,
  debit once, mark sold) + refunds (new ledger credit referencing original debit; history preserved).
- `lib/payments/bachs.ts` — Bachs HQ via official SDK (server-only). `lib/payments/webhook.service.ts` — dedup/credit.
- `lib/services/marketplace.service.ts` — mappers matching existing UI types (dollars), shop queries, admin aggregates.
- `app/api/**` — Route Handlers (thin HTTP layer → services). Consistent `{ok,data}`, `{ok:false,error:{code,message}}`.

## Verification enforcement (central)
KYC `profiles.verificationStatus`: unverified|pending|verified|rejected|suspended — separate from
Better Auth email verification. `requireVerified()` guards checkout, single purchase, and wallet
funding initiation; returns `403 {code:"VERIFICATION_REQUIRED", redirectTo:"/dashboard/settings/profile"}`.
Browsing stays public. Admins review at `/api/admin/verification[/:id]`; every decision is audited
and notified. Submit via the Verification card in Settings → Profile.

## Money flow
Deposit: `POST /api/wallet/deposit` (auth+verified+limits+idempotency) → pending `payments` row →
Bachs `checkoutSessions.create({pricing:{currency,amount:"42.00"}, reference:paymentRef, metadata})`
→ browser redirected to hosted `checkout_url` → Bachs webhook `POST /api/webhooks/bachs`
(SDK `constructEvent` on raw body; amount/currency/reference re-checked) → ledger credit exactly once.
Close-popup recovery: `GET /api/wallet/deposit/:id` re-fetches the session server-side.
No credit ever comes from a redirect/success flag.
Checkout: `POST /api/checkout {items:[{productId,quantity}], idempotencyKey}` — prices/stock from DB only.
Order lifecycle: paid → processing/in_escrow → admin marks delivered → completed/disputed/cancelled (+refund).

## Setup
```bash
cp .env.example .env.local   # fill DATABASE_URL, BETTER_AUTH_SECRET, BACHS_*, CREDENTIALS_ENCRYPTION_KEY (openssl rand -hex 32)
pnpm db:migrate
pnpm db:seed                 # catalog + encrypted vault inventory from lib/marketplace/data.ts
pnpm admin:create            # ADMIN_BOOTSTRAP_* → super_admin
pnpm dev
```
Leave `NEXT_PUBLIC_DEMO_FALLBACK` unset/false in deployed envs. Set `"true"` only for local UI preview
without a DB (enables the pre-backend local mock store). Bachs sandbox base URL is selected by the
`sk_sandbox_` key prefix automatically (SDK); production is a key swap to `sk_live_`.

## Tests
`pnpm test` — Vitest unit tests: Bachs signature accept/tamper/replay/wrong-secret, money conversion,
credential encryption, Zod schemas (checkout/deposit/adjustment/verification). DB integration suite is
guarded by `DATABASE_URL` (see `tests/integration.test.ts`).

## Known production follow-ups
- KYC document bytes: DB stores a private storage key + mime/size validated server-side; wire the
  upload endpoint to a private S3 bucket (keys never public). Admin review UI currently does not render the document.
- Rate limiter is in-process (`lib/rate-limit.ts`); move to Redis for multi-instance deploys.
- Flutterwave UI remains visible but disabled/not-configured; Bachs HQ is the only configured provider.
- Account-history credential view in backend mode uses order-delivered credentials via `/api/orders/:id`;
  the legacy local inventory list remains the demo-mode source.
