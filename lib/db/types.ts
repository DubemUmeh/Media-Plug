import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import {
  user,
  session,
  account,
  verification,
  admins,
  adminSessions,
  adminAccounts,
  adminVerifications,
  profiles,
  verificationSubmissions,
  platforms,
  categories,
  products,
  inventoryAccounts,
  wallets,
  walletTransactions,
  ledgerEntries,
  orders,
  orderItems,
  orderStatusHistory,
  refunds,
  payments,
  webhookEvents,
  notifications,
  messages,
  auditLogs,
  supportTickets,
  platformSettings,
} from "./schema";

/**
 * Central database types — the single source of truth derived from
 * lib/db/schema.ts. Import row/insert types from here everywhere
 * (auth guard, services, API routes, seed scripts) instead of casting
 * query results or re-declaring ad-hoc shapes.
 *
 * Naming: `Db<Table>` = a SELECT row, `NewDb<Table>` = an INSERT value.
 */

/* ---------- Better Auth core ---------- */
export type DbUser = InferSelectModel<typeof user>;
export type NewDbUser = InferInsertModel<typeof user>;
export type DbSession = InferSelectModel<typeof session>;
export type NewDbSession = InferInsertModel<typeof session>;
export type DbAccount = InferSelectModel<typeof account>;
export type NewDbAccount = InferInsertModel<typeof account>;
export type DbVerification = InferSelectModel<typeof verification>;
export type NewDbVerification = InferInsertModel<typeof verification>;

/* ---------- Admin identity domain (separate Better Auth instance) ---------- */
export type DbAdmin = InferSelectModel<typeof admins>;
export type NewDbAdmin = InferInsertModel<typeof admins>;
export type DbAdminSession = InferSelectModel<typeof adminSessions>;
export type NewDbAdminSession = InferInsertModel<typeof adminSessions>;
export type DbAdminAccount = InferSelectModel<typeof adminAccounts>;
export type NewDbAdminAccount = InferInsertModel<typeof adminAccounts>;
export type DbAdminVerification = InferSelectModel<typeof adminVerifications>;
export type NewDbAdminVerification = InferInsertModel<typeof adminVerifications>;

/* ---------- Profiles & KYC ---------- */
export type DbProfile = InferSelectModel<typeof profiles>;
export type NewDbProfile = InferInsertModel<typeof profiles>;
export type DbVerificationSubmission = InferSelectModel<typeof verificationSubmissions>;
export type NewDbVerificationSubmission = InferInsertModel<typeof verificationSubmissions>;

/* ---------- Marketplace catalogue ---------- */
export type DbPlatform = InferSelectModel<typeof platforms>;
export type NewDbPlatform = InferInsertModel<typeof platforms>;
export type DbCategory = InferSelectModel<typeof categories>;
export type NewDbCategory = InferInsertModel<typeof categories>;
export type DbProduct = InferSelectModel<typeof products>;
export type NewDbProduct = InferInsertModel<typeof products>;
export type DbInventoryAccount = InferSelectModel<typeof inventoryAccounts>;
export type NewDbInventoryAccount = InferInsertModel<typeof inventoryAccounts>;

/* ---------- Wallet & ledger ---------- */
export type DbWallet = InferSelectModel<typeof wallets>;
export type NewDbWallet = InferInsertModel<typeof wallets>;
export type DbWalletTransaction = InferSelectModel<typeof walletTransactions>;
export type NewDbWalletTransaction = InferInsertModel<typeof walletTransactions>;
export type DbLedgerEntry = InferSelectModel<typeof ledgerEntries>;
export type NewDbLedgerEntry = InferInsertModel<typeof ledgerEntries>;

/* ---------- Orders & payments ---------- */
export type DbOrder = InferSelectModel<typeof orders>;
export type NewDbOrder = InferInsertModel<typeof orders>;
export type DbOrderItem = InferSelectModel<typeof orderItems>;
export type NewDbOrderItem = InferInsertModel<typeof orderItems>;
export type DbOrderStatusHistory = InferSelectModel<typeof orderStatusHistory>;
export type NewDbOrderStatusHistory = InferInsertModel<typeof orderStatusHistory>;
export type DbRefund = InferSelectModel<typeof refunds>;
export type NewDbRefund = InferInsertModel<typeof refunds>;
export type DbPayment = InferSelectModel<typeof payments>;
export type NewDbPayment = InferInsertModel<typeof payments>;
export type DbWebhookEvent = InferSelectModel<typeof webhookEvents>;
export type NewDbWebhookEvent = InferInsertModel<typeof webhookEvents>;

/* ---------- Comms, audit, support, settings ---------- */
export type DbNotification = InferSelectModel<typeof notifications>;
export type NewDbNotification = InferInsertModel<typeof notifications>;
export type DbMessage = InferSelectModel<typeof messages>;
export type NewDbMessage = InferInsertModel<typeof messages>;
export type DbAuditLog = InferSelectModel<typeof auditLogs>;
export type NewDbAuditLog = InferInsertModel<typeof auditLogs>;
export type DbSupportTicket = InferSelectModel<typeof supportTickets>;
export type NewDbSupportTicket = InferInsertModel<typeof supportTickets>;
export type DbPlatformSettings = InferSelectModel<typeof platformSettings>;
export type NewDbPlatformSettings = InferInsertModel<typeof platformSettings>;

/* ---------- Shared domain unions (mirror the schema comments) ---------- */
export type Role = "user" | "admin" | "super_admin";
export type VerificationStatus =
  | "unverified"
  | "pending"
  | "verified"
  | "rejected"
  | "suspended";
export type SubmissionStatus = "pending" | "approved" | "rejected";
export type DbProductStatus =
  | "draft"
  | "pending_review"
  | "published"
  | "rejected"
  | "suspended";
export type DbInventoryStatus =
  | "draft"
  | "pending_review"
  | "approved"
  | "available"
  | "reserved"
  | "sold"
  | "rejected"
  | "suspended"
  | "removed";
export type WalletStatus = "active" | "frozen";
export type WalletTransactionType =
  | "wallet_deposit"
  | "account_purchase"
  | "refund"
  | "admin_adjustment"
  | "withdrawal";
export type LedgerDirection = "credit" | "debit";
export type MessageSenderRole = "customer" | "admin" | "super_admin";

/** Authenticated principal used across services/API routes (see lib/auth/guard.ts). */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  emailVerified: boolean;
  banned: boolean;
}

/**
 * Shape of the CUSTOMER user object Better Auth returns from getSession().
 * Customers have no role/banned fields — admins are a separate identity
 * domain (see AdminSessionUser). Cast session users to this instead of
 * `Record<string, unknown>`.
 */
export interface SessionUser {
  id: string;
  email: string;
  name: string;
  emailVerified?: boolean;
  [key: string]: unknown;
}

/** Shape of the ADMIN user object the admin Better Auth instance returns. */
export interface AdminSessionUser {
  id: string;
  email: string;
  name: string;
  emailVerified?: boolean;
  role?: string;
  disabled?: boolean;
  [key: string]: unknown;
}
