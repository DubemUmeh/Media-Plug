import {
  pgTable, text, timestamp, boolean, integer, jsonb, uniqueIndex, index, check, primaryKey,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/* ---------- Better Auth core — CUSTOMER domain only ----------
 * `user` contains marketplace customers exclusively. Administrators are a
 * separate identity domain in the `admins` tables below with their own
 * Better Auth instance, sessions, and cookies — never rows in `user`. */
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
export const session = pgTable("session", {
  id: text("id").primaryKey(), expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(), createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(), ipAddress: text("ip_address"), userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
}, (t) => [index("session_user_idx").on(t.userId)]);
export const account = pgTable("account", {
  id: text("id").primaryKey(), accountId: text("account_id").notNull(), providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"), refreshToken: text("refresh_token"), idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"), refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"), password: text("password"), createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [index("account_user_idx").on(t.userId)]);
export const verification = pgTable("verification", {
  id: text("id").primaryKey(), identifier: text("identifier").notNull(), value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(), createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (t) => [index("verification_identifier_idx").on(t.identifier)]);

/* ---------- Better Auth core — ADMIN domain (separate instance, separate tables) ----------
 * Model names in lib/auth/admin-auth.ts: admins / adminSessions / adminAccounts / adminVerifications.
 * No public sign-up: provisioned only via scripts/seed.ts, scripts/create-admin.ts,
 * or POST /api/admin/staff by an existing super admin. */
export const admins = pgTable("admins", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  role: text("role").default("admin").notNull(), // admin | super_admin (within the admin domain only)
  disabled: boolean("disabled").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
export const adminSessions = pgTable("admin_sessions", {
  id: text("id").primaryKey(), expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(), createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(), ipAddress: text("ip_address"), userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => admins.id, { onDelete: "cascade" }),
}, (t) => [index("admin_session_admin_idx").on(t.userId)]);
export const adminAccounts = pgTable("admin_accounts", {
  id: text("id").primaryKey(), accountId: text("account_id").notNull(), providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => admins.id, { onDelete: "cascade" }),
  accessToken: text("access_token"), refreshToken: text("refresh_token"), idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"), refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"), password: text("password"), createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [index("admin_account_admin_idx").on(t.userId)]);
export const adminVerifications = pgTable("admin_verifications", {
  id: text("id").primaryKey(), identifier: text("identifier").notNull(), value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(), createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [index("admin_verification_identifier_idx").on(t.identifier)]);

/* ---------- Profiles & identity verification (KYC, separate from email verification) ---------- */
export const profiles = pgTable("profiles", {
  userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  phone: text("phone"), country: text("country"),
  verificationStatus: text("verification_status").default("unverified").notNull(), // unverified|pending|verified|rejected|suspended
  verificationRejectionReason: text("verification_rejection_reason"),
  verifiedAt: timestamp("verified_at"), suspendedAt: timestamp("suspended_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(), updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
export const verificationSubmissions = pgTable("verification_submissions", {
  id: text("id").primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(), dateOfBirth: text("date_of_birth").notNull(), country: text("country").notNull(),
  documentType: text("document_type").notNull(), // passport|drivers_license|national_id
  documentReference: text("document_reference").notNull(), // opaque private-storage key, never public URL
  documentMimeType: text("document_mime_type").notNull(), documentSizeBytes: integer("document_size_bytes").notNull(),
  status: text("status").default("pending").notNull(), // pending|approved|rejected
  rejectionReason: text("rejection_reason"), reviewedBy: text("reviewed_by"), reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [index("vsub_user_idx").on(t.userId), index("vsub_status_idx").on(t.status)]);

/* ---------- Marketplace catalogue ---------- */
export const platforms = pgTable("platforms", {
  id: text("id").primaryKey(), name: text("name").notNull(), active: boolean("active").default(true).notNull(),
});
export const categories = pgTable("categories", {
  id: text("id").primaryKey(), name: text("name").notNull(), slug: text("slug").notNull().unique(),
  description: text("description").default("").notNull(), active: boolean("active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const products = pgTable("products", {
  id: text("id").primaryKey(), title: text("title").notNull(), platform: text("platform").notNull(),
  categoryId: text("category_id").notNull().references(() => categories.id),
  description: text("description").default("").notNull(),
  priceCents: integer("price_cents").notNull(), currency: text("currency").default("USD").notNull(),
  stockCount: integer("stock_count").default(0).notNull(), // total units owned for this listing (available units are counted from inventory_accounts)
  status: text("status").default("draft").notNull(), // draft|pending_review|published|rejected|suspended
  moderationReason: text("moderation_reason"), sellerId: text("seller_id").references(() => user.id),
  specs: jsonb("specs").$type<Record<string, unknown>>().default({}).notNull(),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(), updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [index("products_platform_idx").on(t.platform), index("products_status_idx").on(t.status), check("products_price_pos", sql`${t.priceCents} > 0`)]);

export const inventoryAccounts = pgTable("inventory_accounts", {
  id: text("id").primaryKey(), productId: text("product_id").notNull().references(() => products.id, { onDelete: "restrict" }),
  handle: text("handle").notNull(), followersCount: integer("followers_count").notNull().default(0),
  accountAgeYear: integer("account_age_year"), country: text("country"),
  ogeIncluded: boolean("oge_included").default(true).notNull(),
  status: text("status").default("draft").notNull(), // draft|pending_review|approved|available|reserved|sold|rejected|suspended|removed
  specsSummary: text("specs_summary").default("").notNull(),
  credentialsEncrypted: text("credentials_encrypted").notNull(), // AES-256-GCM ciphertext, see lib/crypto.ts
  assignedOrderId: text("assigned_order_id"), ownerUserId: text("owner_user_id").references(() => user.id),
  addedAt: timestamp("added_at").defaultNow().notNull(),
}, (t) => [index("inv_product_status_idx").on(t.productId, t.status), uniqueIndex("inv_handle_unique").on(t.handle)]);

/* ---------- Wallet + immutable ledger (amounts in cents) ---------- */
export const wallets = pgTable("wallets", {
  id: text("id").primaryKey(), userId: text("user_id").notNull().unique().references(() => user.id, { onDelete: "cascade" }),
  currency: text("currency").default("USD").notNull(),
  availableCents: integer("available_cents").default(0).notNull(), // cached, reconciled vs ledger
  pendingCents: integer("pending_cents").default(0).notNull(),
  status: text("status").default("active").notNull(), // active|frozen
  createdAt: timestamp("created_at").defaultNow().notNull(), updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [check("wallets_non_negative", sql`${t.availableCents} >= 0 AND ${t.pendingCents} >= 0`)]);
export const walletTransactions = pgTable("wallet_transactions", {
  id: text("id").primaryKey(), reference: text("reference").notNull().unique(),
  walletId: text("wallet_id").notNull().references(() => wallets.id),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // wallet_deposit|account_purchase|refund|admin_adjustment|withdrawal
  description: text("description").notNull(), amountCents: integer("amount_cents").notNull(),
  direction: text("direction").notNull(), // credit|debit
  currency: text("currency").default("USD").notNull(), status: text("status").default("successful").notNull(),
  provider: text("provider"), orderId: text("order_id"), paymentId: text("payment_id"),
  relatedTransactionId: text("related_transaction_id"), auditReason: text("audit_reason"), authorizedBy: text("authorized_by"),
  idempotencyKey: text("idempotency_key").unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [index("wtx_user_idx").on(t.userId)]);
export const ledgerEntries = pgTable("ledger_entries", {
  id: text("id").primaryKey(), walletTransactionId: text("wallet_transaction_id").notNull().references(() => walletTransactions.id),
  walletId: text("wallet_id").notNull().references(() => wallets.id),
  amountCents: integer("amount_cents").notNull(), // signed: credit +, debit -
  balanceAfterCents: integer("balance_after_cents").notNull(),
  idempotencyKey: text("idempotency_key").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [index("ledger_wallet_idx").on(t.walletId)]);

/* ---------- Orders (price snapshot at purchase time) ---------- */
export const orders = pgTable("orders", {
  id: text("id").primaryKey(), reference: text("reference").notNull().unique(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "restrict" }),
  amountCents: integer("amount_cents").notNull(), currency: text("currency").default("USD").notNull(),
  paymentMethod: text("payment_method").default("wallet").notNull(),
  paymentStatus: text("payment_status").default("paid").notNull(), // paid|pending|refunded|failed|partially_refunded
  orderStatus: text("order_status").default("processing").notNull(), // pending|processing|delivered|completed|cancelled|disputed|failed_delivery
  deliveryStatus: text("delivery_status").default("pending_transfer").notNull(),
  walletTransactionId: text("wallet_transaction_id"), idempotencyKey: text("idempotency_key").unique(),
  notes: text("notes"), createdAt: timestamp("created_at").defaultNow().notNull(), deliveredAt: timestamp("delivered_at"),
}, (t) => [index("orders_user_idx").on(t.userId), index("orders_status_idx").on(t.orderStatus)]);
export const orderItems = pgTable("order_items", {
  id: text("id").primaryKey(), orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull(), productTitleSnapshot: text("product_title_snapshot").notNull(),
  platformSnapshot: text("platform_snapshot").notNull(), inventoryAccountId: text("inventory_account_id"),
  handleSnapshot: text("handle_snapshot"), unitPriceCentsSnapshot: integer("unit_price_cents_snapshot").notNull(),
  quantity: integer("quantity").default(1).notNull(),
}, (t) => [index("oitems_order_idx").on(t.orderId)]);
export const orderStatusHistory = pgTable("order_status_history", {
  id: text("id").primaryKey(), orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  title: text("title").notNull(), description: text("description").notNull(),
  orderStatus: text("order_status"), deliveryStatus: text("delivery_status"), actorId: text("actor_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const refunds = pgTable("refunds", {
  id: text("id").primaryKey(), orderId: text("order_id").notNull().references(() => orders.id),
  originalTransactionId: text("original_transaction_id").notNull(), refundTransactionId: text("refund_transaction_id"),
  amountCents: integer("amount_cents").notNull(), reason: text("reason").notNull(),
  initiatedBy: text("initiated_by").notNull(), approvedBy: text("approved_by"),
  status: text("status").default("completed").notNull(), idempotencyKey: text("idempotency_key").unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ---------- Payments (Bachs HQ) ---------- */
export const payments = pgTable("payments", {
  id: text("id").primaryKey(), paymentRef: text("payment_ref").notNull().unique(),
  provider: text("provider").default("bachs_hq").notNull(), providerCheckoutId: text("provider_checkout_id"),
  providerChargeId: text("provider_charge_id"), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  walletId: text("wallet_id"), amountCents: integer("amount_cents").notNull(), currency: text("currency").default("USD").notNull(),
  status: text("status").default("pending_verification").notNull(), // pending_verification|verified|failed|expired|cancelled|needs_reconciliation
  webhookStatus: text("webhook_status").default("awaiting_webhook").notNull(),
  checkoutUrl: text("checkout_url"), failureReason: text("failure_reason"), idempotencyKey: text("idempotency_key").unique(),
  verifiedAt: timestamp("verified_at"), createdAt: timestamp("created_at").defaultNow().notNull(), updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [index("payments_user_idx").on(t.userId), index("payments_checkout_idx").on(t.providerCheckoutId)]);
export const webhookEvents = pgTable("webhook_events", {
  id: text("id").primaryKey(), providerEventId: text("provider_event_id").notNull().unique(),
  eventType: text("event_type").notNull(), provider: text("provider").default("bachs_hq").notNull(),
  paymentId: text("payment_id").references(() => payments.id),
  rawPayload: jsonb("raw_payload"), signatureValid: boolean("signature_valid").default(false).notNull(),
  processingStatus: text("processing_status").default("received").notNull(), // received|processed|duplicate|failed
  processedAt: timestamp("processed_at"), createdAt: timestamp("created_at").defaultNow().notNull(),
});

/* ---------- Notifications, audit, support, settings ---------- */
export const notifications = pgTable("notifications", {
  id: text("id").primaryKey(),
  audience: text("audience").notNull(), // customer|admin|all
  userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
  type: text("type").notNull(), title: text("title").notNull(), message: text("message").notNull(),
  link: text("link"), readAt: timestamp("read_at"), createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [index("notif_user_idx").on(t.userId)]);
/* ---------- Order messages (admin ↔ customer thread per order; login details) ---------- */
export const messages = pgTable("messages", {
  id: text("id").primaryKey(),
  orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  // Plain text, deliberately NOT a FK: senders span two identity domains —
  // customers (`user.id`, sender_role "customer") and administrators
  // (`admins.id`, sender_role "admin"/"super_admin") — so no single FK can
  // reference both. sender_role distinguishes the domain (same pattern as
  // audit_logs.actor_id). A FK to `user` rejected every admin insert.
  senderId: text("sender_id").notNull(),
  senderRole: text("sender_role").notNull(), // customer|admin|super_admin
  body: text("body").notNull(), // AES-256-GCM ciphertext (lib/crypto v1) when isCredentials, else plaintext
  isCredentials: boolean("is_credentials").default(false).notNull(),
  // Per-side read/deleted tracking. Each side has its own pair so one side
  // reading or deleting a message never affects the other side's view:
  // deleting sets only your side's timestamp (hide-for-me), the message
  // remains visible to the other party.
  readByCustomerAt: timestamp("read_by_customer_at"),
  readByAdminAt: timestamp("read_by_admin_at"),
  deletedByCustomerAt: timestamp("deleted_by_customer_at"),
  deletedByAdminAt: timestamp("deleted_by_admin_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [index("msg_order_idx").on(t.orderId), index("msg_sender_idx").on(t.senderId)]);

export const auditLogs = pgTable("audit_logs", {
  id: text("id").primaryKey(), actorId: text("actor_id"), actorEmail: text("actor_email"),
  action: text("action").notNull(), resourceType: text("resource_type"), resourceId: text("resource_id"),
  outcome: text("outcome").default("success").notNull(), metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  ipAddress: text("ip_address"), createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [index("audit_actor_idx").on(t.actorId), index("audit_created_idx").on(t.createdAt)]);
export const supportTickets = pgTable("support_tickets", {
  id: text("id").primaryKey(), userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
  subject: text("subject").notNull(), category: text("category").notNull(), message: text("message").notNull(),
  status: text("status").default("open").notNull(), createdAt: timestamp("created_at").defaultNow().notNull(),
});
export const platformSettings = pgTable("platform_settings", {
  key: text("key").primaryKey(), value: jsonb("value").$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// convenience composite (not a table)
export const _schemaTables = { user, session, account, verification, admins, adminSessions, adminAccounts, adminVerifications, profiles, verificationSubmissions, platforms, categories, products, inventoryAccounts, wallets, walletTransactions, ledgerEntries, orders, orderItems, orderStatusHistory, refunds, payments, webhookEvents, notifications, messages, auditLogs, supportTickets, platformSettings };
export type _PK = typeof primaryKey;
