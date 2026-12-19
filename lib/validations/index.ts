import { z } from "zod";

export const idParam = z.object({ id: z.string().min(1).max(128) });
export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export const shopQuery = paginationQuery.extend({
  q: z.string().max(120).optional(), platform: z.string().max(40).optional(), categoryId: z.string().max(128).optional(),
  availability: z.enum(["all", "available", "low_stock", "sold_out"]).default("all"),
  minPrice: z.coerce.number().nonnegative().optional(), maxPrice: z.coerce.number().positive().optional(),
  minFollowers: z.coerce.number().nonnegative().optional(),
  sort: z.enum(["newest", "price_asc", "price_desc", "followers_desc"]).default("newest"),
  status: z.enum(["published", "draft", "pending_review", "rejected", "suspended", "all"]).default("published"),
});
export const checkoutSchema = z.object({
  items: z.array(z.object({ productId: z.string().min(1).max(128), quantity: z.number().int().min(1).max(10) })).min(1).max(20),
  idempotencyKey: z.string().min(8).max(128),
});
export const singlePurchaseSchema = z.object({ productId: z.string().min(1).max(128), idempotencyKey: z.string().min(8).max(128) });
export const depositSchema = z.object({
  amount: z.number().positive().max(1_000_000), // dollars; validated again server-side against limits/cents
  currency: z.literal("USD").default("USD"),
  idempotencyKey: z.string().min(8).max(128).optional(),
});
export const verificationSubmitSchema = z.object({
  fullName: z.string().trim().min(2).max(120), dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  country: z.string().trim().min(2).max(80),
  documentType: z.enum(["passport", "drivers_license", "national_id"]),
  documentReference: z.string().min(1).max(300), documentMimeType: z.enum(["image/jpeg", "image/png", "application/pdf"]),
  documentSizeBytes: z.number().int().min(1).max(10 * 1024 * 1024),
});
export const verificationReviewSchema = z.object({ decision: z.enum(["approved", "rejected"]), reason: z.string().trim().max(500).optional() })
  .refine((v) => v.decision === "approved" || (v.reason && v.reason.trim().length >= 3), { message: "Rejection reason is required." });
export const walletAdjustSchema = z.object({
  userId: z.string().min(1), amount: z.number().positive().max(1_000_000),
  direction: z.enum(["credit", "debit"]), reason: z.string().trim().min(3).max(500),
  idempotencyKey: z.string().min(8).max(128),
});
export const refundSchema = z.object({
  orderId: z.string().min(1), amount: z.number().positive().optional(), reason: z.string().trim().min(3).max(500),
  idempotencyKey: z.string().min(8).max(128),
});
export const productSchema = z.object({
  title: z.string().trim().min(3).max(200), platform: z.string().min(1).max(40), categoryId: z.string().min(1),
  description: z.string().max(5000).default(""), price: z.number().positive().max(1_000_000),
  status: z.enum(["draft", "pending_review", "published", "rejected", "suspended"]).optional(),
  specs: z.record(z.string(), z.unknown()).optional(),
});
export const inventorySchema = z.object({
  productId: z.string().min(1), handle: z.string().trim().min(1).max(120), followersCount: z.number().int().nonnegative().default(0),
  accountAgeYear: z.number().int().min(1990).max(2100).optional(), country: z.string().max(80).optional(),
  ogeIncluded: z.boolean().default(true), status: z.enum(["draft", "pending_review", "approved", "available", "suspended", "removed"]).optional(),
  specsSummary: z.string().max(500).default(""),
  credentials: z.object({
    username: z.string().max(200), loginEmail: z.string().max(200), password: z.string().max(500),
    originalEmail: z.string().max(200), originalEmailPassword: z.string().max(500),
    twoFactorBackupCodes: z.array(z.string().max(100)).max(20), recoveryNotes: z.string().max(2000),
  }),
});
export const categorySchema = z.object({ name: z.string().trim().min(1).max(120), slug: z.string().trim().min(1).max(120).regex(/^[a-z0-9-]+$/), description: z.string().max(1000).default("") });
export const orderStatusSchema = z.object({
  orderStatus: z.enum(["pending", "processing", "delivered", "completed", "cancelled", "disputed", "failed_delivery"]),
  deliveryStatus: z.enum(["delivered", "in_escrow", "pending_transfer", "cancelled"]).optional(),
  note: z.string().max(1000).optional(),
});
export const notificationReadSchema = z.object({ all: z.boolean().optional(), id: z.string().optional() });
export const messageSendSchema = z.object({
  orderId: z.string().min(1).max(128),
  body: z.string().trim().min(1).max(5000),
  isCredentials: z.boolean().default(false),
});
export const supportTicketSchema = z.object({ subject: z.string().trim().min(1).max(200), category: z.string().min(1).max(120), message: z.string().trim().min(1).max(5000) });
export const settingsSchema = z.record(z.string(), z.unknown());
export const bachsRefundSchema = z.object({
  chargeId: z.string().min(3).max(128),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(), // decimal string in settlement currency; omit = full
  reason: z.string().trim().max(500).optional(),
  idempotencyKey: z.string().min(8).max(128),
});
export const bachsPayoutSchema = z.object({
  destinationId: z.string().min(3).max(64),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
  quoteId: z.string().min(3).max(128).optional(),
  reference: z.string().trim().max(128).optional(),
  idempotencyKey: z.string().min(8).max(128),
}).refine((v) => Boolean(v.amount) !== Boolean(v.quoteId), { message: "Provide exactly one of amount or quoteId." });
export const bachsPayoutQuoteSchema = z.object({
  fromCurrency: z.string().regex(/^[A-Za-z]{3}$/),
  toCurrency: z.string().regex(/^[A-Za-z0-9_]{3,16}$/),
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/),
});export const profileUpdateSchema = z.object({ name: z.string().trim().min(1).max(120).optional(), phone: z.string().max(40).optional(), country: z.string().max(80).optional() });
