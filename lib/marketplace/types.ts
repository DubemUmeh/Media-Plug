export type PlatformId =
  | "instagram"
  | "tiktok"
  | "youtube"
  | "x"
  | "facebook"
  | "snapchat"
  | "telegram"
  | "threads";

export type UserRole = "customer" | "admin";

export type PaymentProvider = "Bachs_HQ" | "Flutterwave";

export type ProductStatus = "published" | "draft";
export type AvailabilityStatus = "available" | "low_stock" | "sold_out";

export type InventoryStatus = "available" | "reserved" | "sold";

export type OrderStatus =
  | "completed"
  | "processing"
  | "pending"
  | "cancelled"
  | "disputed";

export type DeliveryStatus =
  | "delivered"
  | "in_escrow"
  | "pending_transfer"
  | "cancelled";

export type TransactionType =
  | "wallet_deposit"
  | "account_purchase"
  | "refund"
  | "admin_adjustment";

export type TransactionStatus = "successful" | "pending" | "failed";

export type PaymentStatus = "verified" | "pending_verification" | "failed";

export type WebhookStatus = "verified" | "awaiting_webhook" | "failed";

export type NotificationType =
  | "order"
  | "payment"
  | "deposit"
  | "delivery"
  | "announcement"
  | "message";

export interface PlatformInfo {
  id: PlatformId;
  name: string;
  active: boolean;
  totalListings: number;
  avgPrice: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  active: boolean;
  productCount: number;
}

export interface Product {
  id: string;
  title: string;
  platform: PlatformId;
  categoryId: string;
  categoryName: string;
  description: string;
  price: number;
  availability: AvailabilityStatus;
  stockCount: number;
  status: ProductStatus;
  createdAt: string;
  specs: {
    followers: string;
    engagementRate: string;
    accountAge: string;
    country: string;
    originalEmail: boolean;
    monetizationReady: boolean;
    niche: string;
  };
}

export interface AccountCredentials {
  username: string;
  loginEmail: string;
  password: string;
  originalEmail: string;
  originalEmailPassword: string;
  twoFactorBackupCodes: string[];
  recoveryNotes: string;
}

export interface InventoryAccount {
  id: string;
  productId: string;
  productTitle: string;
  platform: PlatformId;
  handle: string;
  followersCount: number;
  accountAgeYear: number;
  country: string;
  ogeIncluded: boolean;
  status: InventoryStatus;
  addedAt: string;
  assignedOrderId?: string;
  ownerCustomerId?: string;
  specsSummary: string;
  /** Protected: only rendered for owning customer (on delivered orders) or authorized admin */
  credentials: AccountCredentials;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  registeredAt: string;
  walletBalance: number;
  totalDeposits: number;
  totalSpending: number;
  totalOrders: number;
  status: "active" | "suspended";
  walletStatus: "active" | "frozen";
  lastWalletActivity: string;
  country: string;
}

export interface OrderTimelineEvent {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  completed: boolean;
}

export interface Order {
  id: string;
  reference: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  productId: string;
  productTitle: string;
  platform: PlatformId;
  inventoryAccountId?: string;
  amount: number;
  paymentMethod: "Wallet Balance";
  paymentStatus: "paid" | "pending" | "refunded" | "failed";
  orderStatus: OrderStatus;
  deliveryStatus: DeliveryStatus;
  transactionId: string;
  transactionReference: string;
  createdAt: string;
  deliveredAt?: string;
  notes?: string;
  timeline: OrderTimelineEvent[];
}

export interface Transaction {
  id: string;
  reference: string;
  customerId: string;
  customerName: string;
  type: TransactionType;
  description: string;
  amount: number;
  direction: "credit" | "debit";
  date: string;
  status: TransactionStatus;
  provider?: PaymentProvider | "Internal Wallet";
  orderId?: string;
  paymentId?: string;
  auditReason?: string;
  authorizedBy?: string;
}

export interface PaymentRecord {
  id: string;
  paymentRef: string;
  providerRef: string;
  customerId: string;
  customerName: string;
  provider: PaymentProvider;
  amount: number;
  currency: "USD";
  status: PaymentStatus;
  webhookStatus: WebhookStatus;
  createdAt: string;
  verifiedAt?: string;
  failureReason?: string;
}

export interface MarketplaceNotification {
  id: string;
  audience: "customer" | "admin" | "all";
  customerId?: string;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  link?: string;
}

/** One message in an order's admin↔customer thread (login details / instructions). */
export interface OrderMessage {
  id: string;
  orderId: string;
  senderId: string;
  senderRole: "customer" | "admin" | "super_admin";
  body: string;
  isCredentials: boolean;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  category: string;
  message: string;
  status: "open" | "in_review" | "resolved";
  createdAt: string;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: "Super Admin" | "Operations Manager" | "Finance & Compliance" | "Support Agent";
  permissions: string[];
  status: "active" | "invited" | "suspended" | "cancelled";
  lastActive: string;
}

export interface PlatformSettingsState {
  general: {
    platformName: string;
    tagline: string;
    supportEmail: string;
    supportPhone: string;
    escrowWindowHours: number;
    defaultCurrency: string;
  };
  payments: {
    bachsHqEnabled: boolean;
    bachsHqPrimary: boolean;
    bachsHqPublicId: string;
    bachsHqWebhookUrl: string;
    flutterwaveEnabled: boolean;
    flutterwavePublicKey: string;
    flutterwaveWebhookUrl: string;
    minDepositUsd: number;
    maxDepositUsd: number;
  };
  notifications: {
    emailOrderUpdates: boolean;
    emailPaymentAlerts: boolean;
    emailDeliveryAlerts: boolean;
    adminDisputeAlerts: boolean;
    adminFailedWebhookAlerts: boolean;
  };
  maintenance: {
    enabled: boolean;
    message: string;
    allowAdminAccess: boolean;
    scheduledWindow: string;
  };
}
