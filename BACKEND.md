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

EMAIL verification (Better Auth `user.emailVerified`, separate from KYC) is surfaced in the customer
dashboard: `components/auth/verify-email-gate.tsx` shows a session-scoped modal while unverified and
`Settings → Profile` renders only `components/dashboard/verify-account-card.tsx` until verified.
Resending goes through `app/api/account/verification-email/route.ts` (auth required, per-user
escalating cooldown 60s → doubling → max 1h, state in the existing `verification` table under
`email-verify-cooldown:<userId>`, 24h reset window). Verification links expire after 30 minutes
(`lib/verification.ts` constants feed `lib/auth/auth.ts` and the email copy). Transactional emails
(`lib/email/templates.ts`) are branded HTML with a plain-text fallback.

## Money flow
Deposit: `POST /api/wallet/deposit` (auth+verified+limits+idempotency) → pending `payments` row →
Bachs `checkoutSessions.create({pricing:{currency,amount:"42.00"}, reference:paymentRef, metadata})`
→ the deposit page opens Bachs' official overlay (`@bachs/js` → `loadBachs()` →
`Bachs.Checkout.open({ checkoutUrl, onEvent })`, component `components/payments/bachs-checkout-overlay.tsx`)
with the hosted `checkout_url` as fallback → Bachs webhook `POST /api/webhooks/bachs`
(SDK `constructEvent` on raw body; amount/currency/reference re-checked) → ledger credit exactly once.
Close-popup recovery: `GET /api/wallet/deposit?paymentRef=` / `GET /api/wallet/deposit/:id`
re-verifies the session server-side (`reconcilePaymentFromBachs`).
No credit ever comes from a redirect/success flag or an overlay event.
Checkout: `POST /api/checkout {items:[{productId,quantity}], idempotencyKey}` — prices/stock from DB only.
Order lifecycle: paid → processing/in_escrow → admin marks delivered → completed/disputed/cancelled (+refund).

## Webhook rules (`lib/payments/webhook.service.ts`)
- Verified with the SDK on the raw body (`X-Bachs-Signature-V2`, 300s tolerance); the placeholder
  secret `replace-me` is rejected explicitly.
- `collection.succeeded` fulfils; `checkout.completed` only when `data.payment_status === "paid"`.
- A success credits only when amount AND currency exactly match the pending record; otherwise the
  payment is flagged `needs_reconciliation` and audited.
- `collection.failed` / `checkout.expired` / `checkout.cancelled` never downgrade a verified payment.
- `collection.underpaid/overpaid` flag reconciliation; `refund.*`, `payout.*`, `dispute.*`,
  `customer.subscription.*` are recorded + audited (never credited to the customer wallet).
- Dedup on provider event id; DB errors propagate (5xx) so Bachs retries.

## Admin wallet (`/admin/admin-wallet`)
Live Bachs merchant account console (admin domain auth). `lib/payments/bachs-admin.ts` wraps the
official SDK (balances, payments, payouts, payout destinations, payout quotes, subscriptions) and the
documented REST API for resources the SDK has no class for (customers, refunds, webhook endpoints/events,
request logs) at `sandbox-api.bachs.io/v1` or `api.bachs.io/v1` by key prefix.
Routes under `app/api/admin/bachs/*`: overview, balances, payments, customers, payouts (+quote/initiate),
subscriptions, webhooks (+official resend), logs, refunds (+create).
Reads require an admin session; refunds and payouts require Super Admin, are idempotent (Idempotency-Key),
confirmed in the UI, and written to the audit log. Bachs' own statuses are shown as-is: a refund stays
`processing` and a payout `pending` until Bachs says otherwise.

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
