"use client";

import React, { createContext, useContext, useMemo, useState } from "react";
import {
  INITIAL_CATEGORIES,
  INITIAL_CUSTOMERS,
  INITIAL_INVENTORY,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PAYMENTS,
  INITIAL_PLATFORMS,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
  INITIAL_STAFF,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_TRANSACTIONS,
} from "./data";
import { useQueryClient } from '@tanstack/react-query';
import { apiFetch, ApiClientError, newIdempotencyKey } from '@/lib/api-client';
import { toast } from "sonner";
import { authClient } from '@/lib/auth/auth-client';
import { adminAuthClient } from '@/lib/auth/admin-auth-client';
import { useWalletQuery, useProductsQuery, useCategoriesQuery, useOrdersQuery, useNotificationsQuery, useAdminNotificationsQuery, useAdminUsersQuery, useAdminOrdersQuery, useAdminPaymentsQuery, useAdminTransactionsQuery, useAdminInventoryQuery, useAdminStatsQuery, useAdminStaffQuery } from '@/hooks/queries';
import { queryKeys } from '@/providers/query-provider';
const DEMO_FALLBACK = process.env.NEXT_PUBLIC_DEMO_FALLBACK === "true";
import type {
  AvailabilityStatus,
  Category,
  Customer,
  DeliveryStatus,
  InventoryAccount,
  MarketplaceNotification,
  Order,
  OrderMessage,
  OrderStatus,
  PaymentProvider,
  PaymentRecord,
  PlatformId,
  PlatformInfo,
  PlatformSettingsState,
  Product,
  StaffMember,
  SupportTicket,
  Transaction,
  UserRole,
} from "./types";

const ACTIVE_CUSTOMER_ID = "cust-amara";
// NOTE: there is deliberately no persisted/shared "role" storage key. Customer
// and admin sessions are independent Better Auth domains that must coexist in
// one browser (even across tabs), so identity is always derived from the
// respective session — never from a single cross-tab flag.

/** Availability is always derived from how many units are available —
 *  never stored independently of the count. */
export const availabilityForStock = (stockCount: number): AvailabilityStatus =>
  stockCount <= 0 ? "sold_out" : stockCount === 1 ? "low_stock" : "available";

interface CustomerPreferences {
  compactTables: boolean;
  showVerificationBadges: boolean;
  defaultPlatformFilter: PlatformId | "all";
  emailOrderUpdates: boolean;
  emailPaymentAlerts: boolean;
  emailDeliveryAlerts: boolean;
}

interface MarketplaceContextValue {
  role: UserRole;
  isAdminAuthenticated: boolean;
  signInAsAdmin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signInAsCustomer: () => Promise<void>;
  /** Ends ONLY the customer-domain session; the admin session is untouched. */
  signOutCustomer: () => Promise<void>;
  /** Ends ONLY the admin-domain session; the customer session is untouched. */
  signOutAdmin: () => Promise<void>;

  activeCustomer: Customer;
  platforms: PlatformInfo[];
  categories: Category[];
  products: Product[];
  inventory: InventoryAccount[];
  customers: Customer[];
  orders: Order[];
  transactions: Transaction[];
  payments: PaymentRecord[];
  notifications: MarketplaceNotification[];
  messages: OrderMessage[];
  supportTickets: SupportTicket[];
  staff: StaffMember[];
  settings: PlatformSettingsState;
  customerPrefs: CustomerPreferences;
  verificationStatus: string;
  isBackendMode: boolean;
  adminStats: unknown;

  // Customer actions
  purchaseProduct: (productId: string) => Promise<{ ok: boolean; orderId?: string; error?: string }>;
  purchaseCart: (
    items: { productId: string; quantity: number }[]
  ) => Promise<{ ok: boolean; orderIds?: string[]; error?: string }>;
  initiateDeposit: (
    amount: number,
    provider: PaymentProvider
  ) => Promise<{ ok: boolean; payment?: PaymentRecord; checkoutUrl?: string; error?: string }>;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (audience: "customer" | "admin") => void;
  updateCustomerProfile: (data: { name: string; email: string; phone: string }) => void;
  updateCustomerPrefs: (patch: Partial<CustomerPreferences>) => void;
  createSupportTicket: (data: { subject: string; category: string; message: string }) => void;
  sendMessage: (
    orderId: string,
    body: string,
    isCredentials?: boolean,
    area?: "customer" | "admin"
  ) => void;
  /** Demo-mode only: removes the order's whole thread from local state. */
  deleteThreadMessages: (orderId: string) => void;

  // Admin actions
  createProduct: (product: Omit<Product, "id" | "createdAt">) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => Promise<{ ok: boolean; error?: string }>;
  addInventoryAccount: (account: Omit<InventoryAccount, "id" | "addedAt">) => InventoryAccount;
  updateInventoryAccount: (id: string, patch: Partial<InventoryAccount>) => void;
  removeInventoryAccount: (id: string) => Promise<{ ok: boolean; error?: string }>;
  createCategory: (data: { name: string; slug: string; description: string }) => void;
  updateCategory: (id: string, patch: Partial<Category>) => void;
  togglePlatform: (id: PlatformId) => void;
  updateOrderStatus: (
    orderId: string,
    orderStatus: OrderStatus,
    deliveryStatus: DeliveryStatus,
    note?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  toggleCustomerStatus: (customerId: string) => void;
  adjustCustomerWallet: (data: {
    customerId: string;
    amount: number;
    direction: "credit" | "debit";
    reason: string;
    authorizedBy: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  sendPlatformAnnouncement: (data: { title: string; message: string; audience: "customer" | "all" }) => void;
  updateSettings: (patch: Partial<PlatformSettingsState>) => void;
  addStaffMember: (member: Omit<StaffMember, "id" | "lastActive">) => void;
  updateStaffMember: (id: string, patch: Partial<StaffMember>) => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<UserRole>("customer");
  const [platforms, setPlatforms] = useState<PlatformInfo[]>(INITIAL_PLATFORMS);
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [inventory, setInventory] = useState<InventoryAccount[]>(INITIAL_INVENTORY);
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [payments, setPayments] = useState<PaymentRecord[]>(INITIAL_PAYMENTS);
  const [notifications, setNotifications] = useState<MarketplaceNotification[]>(INITIAL_NOTIFICATIONS);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(INITIAL_SUPPORT_TICKETS);
  const [messages, setMessages] = useState<OrderMessage[]>(INITIAL_MESSAGES);
  const [staff, setStaff] = useState<StaffMember[]>(INITIAL_STAFF);
  const [settings, setSettings] = useState<PlatformSettingsState>(INITIAL_SETTINGS);
  const [customerPrefs, setCustomerPrefs] = useState<CustomerPreferences>({
    compactTables: false,
    showVerificationBadges: true,
    defaultPlatformFilter: "all",
    emailOrderUpdates: true,
    emailPaymentAlerts: true,
    emailDeliveryAlerts: true,
  });

  const qc = useQueryClient();
  const sessionQ = authClient.useSession();
  const sessionUser = sessionQ.data?.user as unknown as { id: string } | undefined;
  const isBackendMode = Boolean(sessionUser?.id);
  // Admin identity comes ONLY from the separate admin-domain session.
  const adminSessionQ = adminAuthClient.useSession();
  const isAdminUser = Boolean(adminSessionQ.data?.user?.id);
  const walletQ = useWalletQuery(isBackendMode);
  const productsQ = useProductsQuery({ pageSize: 100 }, !isBackendMode || isBackendMode);
  const categoriesQ = useCategoriesQuery();
  const ordersQ = useOrdersQuery(isBackendMode);
  const notificationsQ = useNotificationsQuery(isBackendMode);
  const adminNotificationsQ = useAdminNotificationsQuery(isAdminUser);
  const adminUsersQ = useAdminUsersQuery(isAdminUser);
  const adminOrdersQ = useAdminOrdersQuery(isAdminUser);
  const adminPaymentsQ = useAdminPaymentsQuery(isAdminUser);
  const adminTransactionsQ = useAdminTransactionsQuery(isAdminUser);
  const adminInventoryQ = useAdminInventoryQuery(isAdminUser);
  const adminStatsQ = useAdminStatsQuery(isAdminUser);
  const adminStaffQ = useAdminStaffQuery(isAdminUser);
  const backendProducts = (productsQ.data as { items?: Product[] } | undefined)?.items;
  const backendCategories = categoriesQ.data as Category[] | undefined;
  const backendWallet = walletQ.data as { customer?: Customer; transactions?: Transaction[]; payments?: PaymentRecord[]; verificationStatus?: string } | undefined;
  const backendOrders = (isAdminUser ? (adminOrdersQ.data as Order[] | undefined) : undefined) ?? (ordersQ.data as Order[] | undefined);
  const backendNotifications = notificationsQ.data as MarketplaceNotification[] | undefined;
  const backendAdminNotifications = adminNotificationsQ.data as MarketplaceNotification[] | undefined;
  // Combined backend notifications from BOTH identity domains (deduped by
  // id — "all"-audience rows appear in both lists). Consumers filter by
  // audience, so the customer bell shows customer events (incl. messages)
  // and the admin bell shows admin events. Previously only the customer
  // list was fetched, so the admin bell fell back to demo data.
  const combinedBackendNotifications = useMemo(() => {
    if (backendNotifications === undefined && backendAdminNotifications === undefined) return undefined;
    const byId = new Map<string, MarketplaceNotification>();
    for (const n of [...(backendNotifications ?? []), ...(backendAdminNotifications ?? [])]) byId.set(n.id, n);
    return [...byId.values()];
  }, [backendNotifications, backendAdminNotifications]);
  const backendCustomers = adminUsersQ.data as Customer[] | undefined;
  const backendTransactions = (isAdminUser ? (adminTransactionsQ.data as Transaction[] | undefined) : undefined) ?? backendWallet?.transactions;
  const backendPayments = (isAdminUser ? (adminPaymentsQ.data as PaymentRecord[] | undefined) : undefined) ?? backendWallet?.payments;
  const backendInventory = adminInventoryQ.data as InventoryAccount[] | undefined;
  const backendStaff = adminStaffQ.data as StaffMember[] | undefined;
  const invalidateAll = () => { void qc.invalidateQueries({ queryKey: queryKeys.wallet }); void qc.invalidateQueries({ queryKey: queryKeys.orders }); void qc.invalidateQueries({ queryKey: queryKeys.notifications }); void qc.invalidateQueries({ queryKey: ["products"] }); void qc.invalidateQueries({ queryKey: queryKeys.adminOrders }); void qc.invalidateQueries({ queryKey: queryKeys.adminTransactions }); void qc.invalidateQueries({ queryKey: queryKeys.adminUsers }); void qc.invalidateQueries({ queryKey: queryKeys.adminInventory }); void qc.invalidateQueries({ queryKey: ["admin-payments"] }); void qc.invalidateQueries({ queryKey: ["admin-notifications"] }); };
  // Domain-scoped invalidation for sign-out: ending one identity domain must
  // not disturb the other domain's cached data or session.
  const invalidateCustomerQueries = () => { void qc.invalidateQueries({ queryKey: queryKeys.me }); void qc.invalidateQueries({ queryKey: queryKeys.wallet }); void qc.invalidateQueries({ queryKey: queryKeys.orders }); void qc.invalidateQueries({ queryKey: queryKeys.notifications }); void qc.invalidateQueries({ queryKey: queryKeys.verification }); };
  const invalidateAdminQueries = () => { void qc.invalidateQueries({ queryKey: queryKeys.adminStats }); void qc.invalidateQueries({ queryKey: queryKeys.adminUsers }); void qc.invalidateQueries({ queryKey: queryKeys.adminOrders }); void qc.invalidateQueries({ queryKey: queryKeys.adminPayments }); void qc.invalidateQueries({ queryKey: queryKeys.adminTransactions }); void qc.invalidateQueries({ queryKey: queryKeys.adminInventory }); void qc.invalidateQueries({ queryKey: queryKeys.adminVerification }); void qc.invalidateQueries({ queryKey: queryKeys.adminAudit }); void qc.invalidateQueries({ queryKey: queryKeys.adminSettings }); void qc.invalidateQueries({ queryKey: ["admin-payments"] }); void qc.invalidateQueries({ queryKey: ["admin-staff"] }); };
  const apiErrorMessage = (e: unknown) => e instanceof ApiClientError ? (e.code === "VERIFICATION_REQUIRED" ? "Verification required: complete identity verification before purchasing or funding your wallet." : e.message) : "Backend request failed.";

  /** Standard mutation toasts: loading → completion / error (sonner). */
  const withActionToast = async <T extends { ok: boolean; error?: string }>(
    run: () => Promise<T>,
    loading: string,
    success: string
  ): Promise<T> => {
    const id = toast.loading(loading);
    try {
      const res = await run();
      if (res.ok) toast.success(success, { id });
      else toast.error(res.error ?? "Action failed. Please try again.", { id });
      return res;
    } catch (e) {
      const message = apiErrorMessage(e);
      toast.error(message, { id });
      return { ok: false, error: message } as T;
    }
  };

  // `role` is a tab-local UI hint for message labelling only. It is never
  // persisted and never treated as authentication: `isAdminAuthenticated`
  // below is derived solely from the admin-domain session, and customer-area
  // identity solely from the customer-domain session.
  const signInAsAdmin = async (email: string, password: string) => {
    try {
      // Admin-domain sign-in only — customer credentials never authenticate here.
      const res = await adminAuthClient.signIn.email({ email: email.trim(), password, rememberMe: true });
      if (res.error) return { ok: false, error: res.error.message ?? "Invalid administrator credentials." };
      setRole("admin"); invalidateAdminQueries();
      return { ok: true };
    } catch {
      if (!DEMO_FALLBACK) return { ok: false, error: "Administrator sign-in failed. Check your credentials." };
      if (!email.trim().toLowerCase().endsWith("@mediaplugs.io") || password.trim().length < 4) return { ok: false, error: "Invalid administrator credentials. Use an authorized @mediaplugs.io admin account." };
      setRole("admin"); return { ok: true };
    }
  };

  const signInAsCustomer = async () => { setRole("customer"); };

  // Domain-scoped sign-outs. The previous single signOut() ended BOTH the
  // customer and admin sessions, so logging out in one tab/area silently
  // destroyed the other area's session too. Each function below touches
  // only its own Better Auth client (its own endpoint, cookies and session
  // row) and only its own area's query cache.
  const signOutCustomer = async () => {
    try { await authClient.signOut(); } catch { /* demo mode */ }
    invalidateCustomerQueries();
  };

  const signOutAdmin = async () => {
    try { await adminAuthClient.signOut(); } catch { /* demo mode */ }
    setRole("customer");
    invalidateAdminQueries();
  };

  const localActiveCustomer = useMemo(
    () => customers.find((c) => c.id === ACTIVE_CUSTOMER_ID) ?? customers[0],
    [customers]
  );
  const activeCustomer = backendWallet?.customer ?? localActiveCustomer;
  const verificationStatus = backendWallet?.verificationStatus ?? "unverified";

  const purchaseProductLocal = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return { ok: false, error: "Listing not found." };
    if (product.status !== "published") {
      return { ok: false, error: "This listing is currently unavailable." };
    }
    if (product.availability === "sold_out" || product.stockCount <= 0) {
      return { ok: false, error: "This account listing is sold out." };
    }
    if (activeCustomer.status === "suspended" || activeCustomer.walletStatus === "frozen") {
      return { ok: false, error: "Your account or wallet is currently restricted." };
    }
    if (activeCustomer.walletBalance < product.price) {
      return {
        ok: false,
        error: `Insufficient wallet balance ($${activeCustomer.walletBalance.toFixed(2)} available, $${product.price.toFixed(2)} required). Fund your wallet first.`,
      };
    }

    const availableUnit = inventory.find(
      (u) => u.productId === product.id && u.status === "available"
    );
    const nowIso = new Date().toISOString();
    const orderNum = 9000 + orders.length + 1;
    const txnNum = 5000 + transactions.length + 1;
    const orderId = `ord-${orderNum}`;
    const orderRef = `KM-ORD-${orderNum}`;
    const txnId = `txn-${txnNum}`;
    const txnRef = `KM-TXN-${txnNum}`;

    setCustomers((prev) =>
      prev.map((c) =>
        c.id === activeCustomer.id
          ? {
              ...c,
              walletBalance: Number((c.walletBalance - product.price).toFixed(2)),
              totalSpending: Number((c.totalSpending + product.price).toFixed(2)),
              totalOrders: c.totalOrders + 1,
              lastWalletActivity: nowIso,
            }
          : c
      )
    );

    if (availableUnit) {
      setInventory((prev) =>
        prev.map((u) =>
          u.id === availableUnit.id
            ? {
                ...u,
                status: "sold",
                assignedOrderId: orderId,
                ownerCustomerId: activeCustomer.id,
              }
            : u
        )
      );
    }

    const nextStock = Math.max(0, product.stockCount - 1);
    setProducts((prev) =>
      prev.map((p) =>
        p.id === product.id
          ? {
              ...p,
              stockCount: nextStock,
              availability: availabilityForStock(nextStock),
            }
          : p
      )
    );

    const newTxn: Transaction = {
      id: txnId,
      reference: txnRef,
      customerId: activeCustomer.id,
      customerName: activeCustomer.name,
      type: "account_purchase",
      description: `Purchase: ${product.title} (${orderRef})`,
      amount: product.price,
      direction: "debit",
      date: nowIso,
      status: "successful",
      provider: "Internal Wallet",
      orderId,
    };

    const newOrder: Order = {
      id: orderId,
      reference: orderRef,
      customerId: activeCustomer.id,
      customerName: activeCustomer.name,
      customerEmail: activeCustomer.email,
      productId: product.id,
      productTitle: product.title,
      platform: product.platform,
      inventoryAccountId: availableUnit?.id,
      amount: product.price,
      paymentMethod: "Wallet Balance",
      paymentStatus: "paid",
      orderStatus: availableUnit ? "completed" : "pending",
      deliveryStatus: availableUnit ? "delivered" : "pending_transfer",
      transactionId: txnId,
      transactionReference: txnRef,
      createdAt: nowIso,
      deliveredAt: availableUnit ? nowIso : undefined,
      timeline: [
        {
          id: "tl-1",
          title: "Order Placed & Wallet Debited",
          description: `$${product.price.toFixed(2)} deducted from customer wallet balance.`,
          timestamp: nowIso,
          completed: true,
        },
        {
          id: "tl-2",
          title: availableUnit ? "Credentials Delivered" : "Awaiting Inventory Assignment",
          description: availableUnit
            ? `Account ${availableUnit.handle} unlocked in Account History.`
            : "Operations team will assign verified account credentials shortly.",
          timestamp: availableUnit ? nowIso : "Pending",
          completed: Boolean(availableUnit),
        },
      ],
    };

    setTransactions((prev) => [newTxn, ...prev]);
    setOrders((prev) => [newOrder, ...prev]);
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        audience: "customer",
        customerId: activeCustomer.id,
        type: availableUnit ? "delivery" : "order",
        title: availableUnit
          ? `Account Delivered — ${orderRef}`
          : `Order Placed — ${orderRef}`,
        message: availableUnit
          ? `${availableUnit.handle} credentials are now available in your Account History.`
          : `Your order for ${product.title} is queued for transfer verification.`,
        createdAt: nowIso,
        read: false,
        link: `/dashboard/orders/${orderId}`,
      },
      ...prev,
    ]);

    return { ok: true, orderId };
  };

  const purchaseCartLocal = (items: { productId: string; quantity: number }[]) => {
    if (items.length === 0) {
      return { ok: false, error: "Your cart is empty." };
    }
    if (activeCustomer.status === "suspended" || activeCustomer.walletStatus === "frozen") {
      return { ok: false, error: "Your account or wallet is currently restricted." };
    }

    // Validate every line against the live catalogue before charging anything.
    const lines: { product: Product; quantity: number }[] = [];
    for (const item of items) {
      const product = products.find((p) => p.id === item.productId);
      if (!product) {
        return {
          ok: false,
          error: "An account in your cart is no longer available. Remove it and try again.",
        };
      }
      if (product.status !== "published") {
        return { ok: false, error: `${product.title} is currently unavailable.` };
      }
      const quantity = Math.max(1, Math.floor(item.quantity));
      if (product.availability === "sold_out" || product.stockCount < quantity) {
        return {
          ok: false,
          error: `${product.title} only has ${product.stockCount} unit(s) available. Update your cart.`,
        };
      }
      lines.push({ product, quantity });
    }

    // Prices are re-read from the catalogue, never trusted from the client cart.
    const total = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
    if (activeCustomer.walletBalance < total) {
      return {
        ok: false,
        error: `Insufficient wallet balance ($${activeCustomer.walletBalance.toFixed(2)} available, $${total.toFixed(2)} required). Fund your wallet first.`,
      };
    }

    const nowIso = new Date().toISOString();
    const newOrders: Order[] = [];
    const newTransactions: Transaction[] = [];
    const newNotifications: MarketplaceNotification[] = [];
    const claimedInventory = new Map<string, string>();
    let orderSeq = 9000 + orders.length;
    let txnSeq = 5000 + transactions.length;

    for (const line of lines) {
      for (let unit = 0; unit < line.quantity; unit += 1) {
        orderSeq += 1;
        txnSeq += 1;
        const orderId = `ord-${orderSeq}`;
        const orderRef = `KM-ORD-${orderSeq}`;
        const txnId = `txn-${txnSeq}`;
        const txnRef = `KM-TXN-${txnSeq}`;
        const availableUnit = inventory.find(
          (u) => u.productId === line.product.id && u.status === "available" && !claimedInventory.has(u.id)
        );
        if (availableUnit) claimedInventory.set(availableUnit.id, orderId);

        newTransactions.push({
          id: txnId,
          reference: txnRef,
          customerId: activeCustomer.id,
          customerName: activeCustomer.name,
          type: "account_purchase",
          description: `Purchase: ${line.product.title} (${orderRef})`,
          amount: line.product.price,
          direction: "debit",
          date: nowIso,
          status: "successful",
          provider: "Internal Wallet",
          orderId,
        });

        newOrders.push({
          id: orderId,
          reference: orderRef,
          customerId: activeCustomer.id,
          customerName: activeCustomer.name,
          customerEmail: activeCustomer.email,
          productId: line.product.id,
          productTitle: line.product.title,
          platform: line.product.platform,
          inventoryAccountId: availableUnit?.id,
          amount: line.product.price,
          paymentMethod: "Wallet Balance",
          paymentStatus: "paid",
          orderStatus: availableUnit ? "completed" : "pending",
          deliveryStatus: availableUnit ? "delivered" : "pending_transfer",
          transactionId: txnId,
          transactionReference: txnRef,
          createdAt: nowIso,
          deliveredAt: availableUnit ? nowIso : undefined,
          timeline: [
            {
              id: "tl-1",
              title: "Order Placed & Wallet Debited",
              description: `$${line.product.price.toFixed(2)} deducted from customer wallet balance.`,
              timestamp: nowIso,
              completed: true,
            },
            {
              id: "tl-2",
              title: availableUnit ? "Credentials Delivered" : "Awaiting Inventory Assignment",
              description: availableUnit
                ? `Account ${availableUnit.handle} unlocked in Account History.`
                : "Operations team will assign verified account credentials shortly.",
              timestamp: availableUnit ? nowIso : "Pending",
              completed: Boolean(availableUnit),
            },
          ],
        });

        newNotifications.push({
          id: `notif-${Date.now()}-${orderId}`,
          audience: "customer",
          customerId: activeCustomer.id,
          type: availableUnit ? "delivery" : "order",
          title: availableUnit ? `Account Delivered — ${orderRef}` : `Order Placed — ${orderRef}`,
          message: availableUnit
            ? `${availableUnit.handle} credentials are now available in your Account History.`
            : `Your order for ${line.product.title} is queued for transfer verification.`,
          createdAt: nowIso,
          read: false,
          link: `/dashboard/orders/${orderId}`,
        });
      }
    }

    const stockUsed = new Map<string, number>();
    for (const line of lines) {
      stockUsed.set(line.product.id, (stockUsed.get(line.product.id) ?? 0) + line.quantity);
    }

    setCustomers((prev) =>
      prev.map((c) =>
        c.id === activeCustomer.id
          ? {
              ...c,
              walletBalance: Number((c.walletBalance - total).toFixed(2)),
              totalSpending: Number((c.totalSpending + total).toFixed(2)),
              totalOrders: c.totalOrders + newOrders.length,
              lastWalletActivity: nowIso,
            }
          : c
      )
    );

    if (claimedInventory.size > 0) {
      setInventory((prev) =>
        prev.map((u) => {
          const orderId = claimedInventory.get(u.id);
          return orderId
            ? { ...u, status: "sold", assignedOrderId: orderId, ownerCustomerId: activeCustomer.id }
            : u;
        })
      );
    }

    setProducts((prev) =>
      prev.map((p) => {
        const used = stockUsed.get(p.id) ?? 0;
        if (used === 0) return p;
        const nextStock = Math.max(0, p.stockCount - used);
        return {
          ...p,
          stockCount: nextStock,
          availability: availabilityForStock(nextStock),
        };
      })
    );

    setTransactions((prev) => [...newTransactions, ...prev]);
    setOrders((prev) => [...newOrders, ...prev]);
    setNotifications((prev) => [...newNotifications, ...prev]);

    return { ok: true, orderIds: newOrders.map((o) => o.id) };
  };

  const initiateDepositLocal = (amount: number, provider: PaymentProvider) => {
    if (!Number.isFinite(amount) || amount < settings.payments.minDepositUsd) {
      return {
        ok: false,
        error: `Minimum deposit is $${settings.payments.minDepositUsd.toFixed(2)}.`,
      };
    }
    if (amount > settings.payments.maxDepositUsd) {
      return {
        ok: false,
        error: `Maximum single deposit is $${settings.payments.maxDepositUsd.toLocaleString()}.`,
      };
    }
    if (provider === "Bachs_HQ" && !settings.payments.bachsHqEnabled) {
      return { ok: false, error: "Bachs_HQ is currently disabled." };
    }
    if (provider === "Flutterwave" && !settings.payments.flutterwaveEnabled) {
      return { ok: false, error: "Flutterwave is currently disabled." };
    }

    const nowIso = new Date().toISOString();
    const num = 7000 + payments.length + 1;
    const payId = `pay-${num}`;
    const paymentRef = `KM-PAY-${num}`;
    const providerRef =
      provider === "Bachs_HQ" ? `BHQ-${num}84-PENDING` : `FLW-${num}29-PENDING`;

    const payment: PaymentRecord = {
      id: payId,
      paymentRef,
      providerRef,
      customerId: activeCustomer.id,
      customerName: activeCustomer.name,
      provider,
      amount,
      currency: "USD",
      status: "pending_verification",
      webhookStatus: "awaiting_webhook",
      createdAt: nowIso,
    };

    const txnNum = 5000 + transactions.length + 1;
    const pendingTxn: Transaction = {
      id: `txn-${txnNum}`,
      reference: `KM-TXN-${txnNum}`,
      customerId: activeCustomer.id,
      customerName: activeCustomer.name,
      type: "wallet_deposit",
      description: `Pending Deposit via ${provider} (Awaiting Verified Webhook)`,
      amount,
      direction: "credit",
      date: nowIso,
      status: "pending",
      provider,
      paymentId: payId,
    };

    // Important: walletBalance is NOT credited until provider webhook confirms payment.
    setPayments((prev) => [payment, ...prev]);
    setTransactions((prev) => [pendingTxn, ...prev]);
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        audience: "customer",
        customerId: activeCustomer.id,
        type: "payment",
        title: `Deposit Initiated — ${paymentRef}`,
        message: `$${amount.toFixed(2)} via ${provider} is awaiting verified webhook confirmation before wallet credit.`,
        createdAt: nowIso,
        read: false,
        link: "/dashboard/wallet",
      },
      ...prev,
    ]);

    return { ok: true, payment };
  };

  const purchaseProduct = async (productId: string) =>
    withActionToast(async () => {
      if (isBackendMode) {
        try { const r = await apiFetch<{ orderId: string }>("/api/orders", { method: "POST", body: JSON.stringify({ productId, idempotencyKey: newIdempotencyKey() }) }); invalidateAll(); return { ok: true, orderId: r.orderId }; }
        catch (e) { return { ok: false, error: apiErrorMessage(e) }; }
      }
      if (!DEMO_FALLBACK) return { ok: false, error: "Please sign in to complete a purchase." };
      return purchaseProductLocal(productId);
    }, "Processing purchase...", "Purchase completed");
  const purchaseCart = async (items: { productId: string; quantity: number }[]) =>
    withActionToast(async () => {
      if (isBackendMode) {
        try { const r = await apiFetch<{ orderIds: string[] }>("/api/checkout", { method: "POST", body: JSON.stringify({ items, idempotencyKey: newIdempotencyKey() }) }); invalidateAll(); return { ok: true, orderIds: r.orderIds }; }
        catch (e) { return { ok: false, error: apiErrorMessage(e) }; }
      }
      if (!DEMO_FALLBACK) return { ok: false, error: "Please sign in to complete checkout." };
      return purchaseCartLocal(items);
    }, "Processing checkout...", "Checkout completed");
  const initiateDeposit = async (amount: number, provider: PaymentProvider) =>
    withActionToast(async () => {
      if (provider === "Flutterwave") return { ok: false, error: "Bachs HQ is the configured payment provider. Flutterwave is not enabled on the backend." };
      if (isBackendMode) {
        try { const r = await apiFetch<{ payment: PaymentRecord; checkoutUrl?: string }>("/api/wallet/deposit", { method: "POST", body: JSON.stringify({ amount, currency: "USD", idempotencyKey: newIdempotencyKey() }) }); invalidateAll(); return { ok: true, payment: r.payment, checkoutUrl: r.checkoutUrl }; }
        catch (e) { return { ok: false, error: apiErrorMessage(e) }; }
      }
      if (!DEMO_FALLBACK) return { ok: false, error: "Please sign in and verify your account to fund your wallet." };
      return initiateDepositLocal(amount, provider);
    }, "Initiating deposit...", "Deposit initiated — awaiting provider confirmation");
  const deleteProduct = async (id: string) =>
    withActionToast(async () => {
      if (isBackendMode) { try { await apiFetch(`/api/admin/products/${id}`, { method: "DELETE" }); invalidateAll(); return { ok: true }; } catch (e) { return { ok: false, error: apiErrorMessage(e) }; } }
      if (!DEMO_FALLBACK) return { ok: false, error: "Sign in as admin to manage products." };
      return deleteProductLocal(id);
    }, "Deleting product...", "Product deleted");
  const removeInventoryAccount = async (id: string) =>
    withActionToast(async () => {
      if (isBackendMode) { try { await apiFetch(`/api/admin/inventory/${id}`, { method: "DELETE" }); invalidateAll(); return { ok: true }; } catch (e) { return { ok: false, error: apiErrorMessage(e) }; } }
      if (!DEMO_FALLBACK) return { ok: false, error: "Sign in as admin to manage inventory." };
      return removeInventoryAccountLocal(id);
    }, "Removing inventory unit...", "Inventory unit removed");
  const adjustCustomerWallet = async (data: { customerId: string; amount: number; direction: "credit" | "debit"; reason: string; authorizedBy: string }) =>
    withActionToast(async () => {
      if (!data.reason.trim()) return { ok: false, error: "An audit reason is required." };
      if (isBackendMode) { try { await apiFetch("/api/admin/wallets", { method: "POST", body: JSON.stringify({ userId: data.customerId, amount: data.amount, direction: data.direction, reason: data.reason, idempotencyKey: newIdempotencyKey() }) }); invalidateAll(); return { ok: true }; } catch (e) { return { ok: false, error: apiErrorMessage(e) }; } }
      if (!DEMO_FALLBACK) return { ok: false, error: "Sign in as a super admin to adjust wallets." };
      return adjustCustomerWalletLocal(data);
    }, "Adjusting wallet...", "Wallet adjusted");

  const invalidateNotificationQueries = () => {
    void qc.invalidateQueries({ queryKey: queryKeys.notifications });
    void qc.invalidateQueries({ queryKey: ["admin-notifications"] });
  };

  const markNotificationRead = (id: string) => {
    // Pick the identity domain from the notification's audience so admin
    // alerts are marked read against the admin session (and vice versa).
    const target =
      combinedBackendNotifications?.find((n) => n.id === id) ??
      notifications.find((n) => n.id === id);
    const useAdmin = target?.audience === "admin" && isAdminUser;
    if (useAdmin || isBackendMode) {
      void apiFetch("/api/notifications", {
        method: "PATCH",
        headers: { "x-mp-area": useAdmin ? "admin" : "customer" },
        body: JSON.stringify({ id }),
      }).then(invalidateNotificationQueries).catch(() => {});
    }
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = (audience: "customer" | "admin") => {
    if (audience === "admin" ? isAdminUser : isBackendMode) {
      void apiFetch("/api/notifications", {
        method: "PATCH",
        headers: { "x-mp-area": audience },
        body: JSON.stringify({ all: true }),
      }).then(invalidateNotificationQueries).catch(() => {});
    }
    setNotifications((prev) =>
      prev.map((n) =>
        n.audience === audience || n.audience === "all" ? { ...n, read: true } : n
      )
    );
  };

  const updateCustomerProfile = (data: { name: string; email: string; phone: string }) => {
    setCustomers((prev) =>
      prev.map((c) => (c.id === activeCustomer.id ? { ...c, ...data } : c))
    );
  };

  const updateCustomerPrefs = (patch: Partial<CustomerPreferences>) => {
    setCustomerPrefs((prev) => ({ ...prev, ...patch }));
  };

  const createSupportTicket = (data: { subject: string; category: string; message: string }) => {
    const ticket: SupportTicket = {
      id: `tkt-${100 + supportTickets.length + 1}`,
      subject: data.subject,
      category: data.category,
      message: data.message,
      status: "open",
      createdAt: new Date().toISOString(),
    };
    setSupportTickets((prev) => [ticket, ...prev]);
  };

  // Local/demo send path. The backend (signed-in) path is handled by
  // MessagesPage via /api/messages directly, because the acting identity
  // depends on which area (customer vs admin) the page belongs to — the two
  // sessions coexist in one browser, so a single tab-local role hint (which
  // resets on refresh) must never decide who is sending.
  const sendMessage = (
    orderId: string,
    body: string,
    isCredentials = false,
    area?: "customer" | "admin"
  ) => {
    const fromAdmin = area ? area === "admin" : role === "admin";
    const message: OrderMessage = {
      id: `msg-${Date.now().toString(36)}`,
      orderId,
      senderId: fromAdmin
        ? (adminSessionQ.data?.user?.id ?? "admin")
        : activeCustomer.id,
      senderRole: fromAdmin ? "admin" : "customer",
      body,
      isCredentials,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, message]);
  };

  const deleteThreadMessages = (orderId: string) => {
    setMessages((prev) => prev.filter((m) => m.orderId !== orderId));
  };

  const createProduct = (data: Omit<Product, "id" | "createdAt">) => {
    const newProduct: Product = {
      ...data,
      availability: availabilityForStock(data.stockCount),
      id: `prod-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
    };
    setProducts((prev) => [newProduct, ...prev]);
    return newProduct;
  };

  const adjustProductStock = (productId: string, delta: number) => {
    if (delta === 0) return;
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        const stockCount = Math.max(0, p.stockCount + delta);
        return { ...p, stockCount, availability: availabilityForStock(stockCount) };
      })
    );
  };

  const updateProduct = (id: string, patch: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const next = { ...p, ...patch };
        // Availability follows the available-unit count, always.
        if (patch.stockCount !== undefined) {
          next.availability = availabilityForStock(patch.stockCount);
        }
        return next;
      })
    );
  };

  const deleteProductLocal = (id: string) => {
    const hasOrders = orders.some((o) => o.productId === id);
    if (hasOrders) {
      return {
        ok: false,
        error: "Cannot delete a product with existing customer orders. Unpublish it instead.",
      };
    }
    setProducts((prev) => prev.filter((p) => p.id !== id));
    return { ok: true };
  };

  const addInventoryAccount = (account: Omit<InventoryAccount, "id" | "addedAt">) => {
    const created: InventoryAccount = {
      ...account,
      id: `inv-${1000 + inventory.length + 1}`,
      addedAt: new Date().toISOString(),
    };
    setInventory((prev) => [created, ...prev]);
    if (created.status === "available") adjustProductStock(created.productId, 1);
    return created;
  };

  const updateInventoryAccount = (id: string, patch: Partial<InventoryAccount>) => {
    const before = inventory.find((a) => a.id === id);
    setInventory((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
    if (before) {
      const wasAvailable = before.status === "available";
      const isAvailable = (patch.status ?? before.status) === "available";
      const beforeProduct = before.productId;
      const afterProduct = patch.productId ?? before.productId;
      if (beforeProduct === afterProduct) {
        if (wasAvailable && !isAvailable) adjustProductStock(beforeProduct, -1);
        if (!wasAvailable && isAvailable) adjustProductStock(beforeProduct, 1);
      } else {
        if (wasAvailable) adjustProductStock(beforeProduct, -1);
        if (isAvailable) adjustProductStock(afterProduct, 1);
      }
    }
  };

  const removeInventoryAccountLocal = (id: string) => {
    const unit = inventory.find((a) => a.id === id);
    if (!unit) return { ok: false, error: "Inventory account not found." };
    if (unit.status !== "available") {
      return { ok: false, error: "Only unsold, unreserved inventory accounts can be removed." };
    }
    setInventory((prev) => prev.filter((a) => a.id !== id));
    adjustProductStock(unit.productId, -1);
    return { ok: true };
  };

  const createCategory = (data: { name: string; slug: string; description: string }) => {
    const created: Category = {
      id: `cat-${Date.now().toString(36)}`,
      name: data.name,
      slug: data.slug,
      description: data.description,
      active: true,
      productCount: 0,
    };
    setCategories((prev) => [created, ...prev]);
  };

  const updateCategory = (id: string, patch: Partial<Category>) => {
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const togglePlatform = (id: PlatformId) => {
    setPlatforms((prev) =>
      prev.map((p) => (p.id === id ? { ...p, active: !p.active } : p))
    );
  };

  const updateOrderStatus = async (
    orderId: string,
    orderStatus: OrderStatus,
    deliveryStatus: DeliveryStatus,
    note?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    // Backend path: persist through PATCH /api/admin/orders/[id]. This MUST
    // key off the admin-domain session — `isBackendMode` only tracks the
    // customer session, so an admin-only browser would never call the API
    // and the change would silently vanish on refetch/refresh (the orders
    // list is served from react-query data, which overrides local state).
    if (isAdminUser) {
      return withActionToast(async () => {
        try {
          await apiFetch(`/api/admin/orders/${orderId}`, {
            method: "PATCH",
            body: JSON.stringify({ orderStatus, deliveryStatus, note }),
          });
          invalidateAll();
          return { ok: true };
        } catch (e) {
          return { ok: false, error: apiErrorMessage(e) };
        }
      }, "Updating order...", "Order updated");
    }
    if (!DEMO_FALLBACK) {
      return { ok: false, error: "Sign in as an administrator to update this order." };
    }
    const nowIso = new Date().toISOString();
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        return {
          ...o,
          orderStatus,
          deliveryStatus,
          paymentStatus: orderStatus === "cancelled" ? "refunded" : o.paymentStatus,
          deliveredAt: deliveryStatus === "delivered" ? nowIso : o.deliveredAt,
          notes: note ?? o.notes,
          timeline: [
            ...o.timeline,
            {
              id: `tl-${o.timeline.length + 1}`,
              title: `Order ${orderStatus.toUpperCase()} · Delivery ${deliveryStatus.replace(/_/g, " ").toUpperCase()}`,
              description: note || "Updated by MediaPlugs Administrator.",
              timestamp: nowIso,
              completed: true,
            },
          ],
        };
      })
    );
    return { ok: true };
  };

  const toggleCustomerStatus = (customerId: string) => {
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === customerId
          ? {
              ...c,
              status: c.status === "active" ? "suspended" : "active",
              walletStatus: c.status === "active" ? "frozen" : "active",
            }
          : c
      )
    );
  };

  const adjustCustomerWalletLocal = (data: {
    customerId: string;
    amount: number;
    direction: "credit" | "debit";
    reason: string;
    authorizedBy: string;
  }) => {
    if (!data.reason.trim() || !data.authorizedBy.trim()) {
      return { ok: false, error: "Authorization identity and audit reason are required." };
    }
    if (!Number.isFinite(data.amount) || data.amount <= 0) {
      return { ok: false, error: "Adjustment amount must be greater than zero." };
    }
    const target = customers.find((c) => c.id === data.customerId);
    if (!target) return { ok: false, error: "Customer not found." };
    if (data.direction === "debit" && target.walletBalance < data.amount) {
      return { ok: false, error: "Debit exceeds customer available wallet balance." };
    }

    const nowIso = new Date().toISOString();
    const delta = data.direction === "credit" ? data.amount : -data.amount;
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === data.customerId
          ? {
              ...c,
              walletBalance: Number((c.walletBalance + delta).toFixed(2)),
              lastWalletActivity: nowIso,
            }
          : c
      )
    );

    const txnNum = 5000 + transactions.length + 1;
    const auditTxn: Transaction = {
      id: `txn-${txnNum}`,
      reference: `KM-TXN-${txnNum}`,
      customerId: target.id,
      customerName: target.name,
      type: "admin_adjustment",
      description: `Manual Wallet ${data.direction === "credit" ? "Credit" : "Debit"}: ${data.reason}`,
      amount: data.amount,
      direction: data.direction,
      date: nowIso,
      status: "successful",
      provider: "Internal Wallet",
      auditReason: data.reason,
      authorizedBy: data.authorizedBy,
    };
    setTransactions((prev) => [auditTxn, ...prev]);
    return { ok: true };
  };

  const sendPlatformAnnouncement = (data: {
    title: string;
    message: string;
    audience: "customer" | "all";
  }) => {
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        audience: data.audience,
        type: "announcement",
        title: data.title,
        message: data.message,
        createdAt: new Date().toISOString(),
        read: false,
      },
      ...prev,
    ]);
  };

  const updateSettings = (patch: Partial<PlatformSettingsState>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const addStaffMember = (member: Omit<StaffMember, "id" | "lastActive">) => {
    setStaff((prev) => [
      ...prev,
      {
        ...member,
        id: `staff-${prev.length + 1}`,
        lastActive: new Date().toISOString(),
      },
    ]);
  };

  const updateStaffMember = (id: string, patch: Partial<StaffMember>) => {
    setStaff((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  return (
    <MarketplaceContext.Provider
      value={{
        role,
        // Admin authentication comes ONLY from the admin-domain session.
        // (Previously a persisted localStorage role flag could satisfy this
        // without any admin session, conflating the two identity domains.)
        isAdminAuthenticated: isAdminUser,
        signInAsAdmin,
        signInAsCustomer,
        signOutCustomer,
        signOutAdmin,
        activeCustomer,
        platforms,
        categories: backendCategories ?? categories,
        products: backendProducts ?? products,
        inventory: backendInventory ?? inventory,
        customers: backendCustomers ?? customers,
        orders: backendOrders ?? orders,
        transactions: backendTransactions ?? transactions,
        payments: backendPayments ?? payments,
        notifications: combinedBackendNotifications ?? notifications,
        messages,
        supportTickets,
        staff: backendStaff ?? staff,
        settings,
        customerPrefs,
        verificationStatus,
        isBackendMode,
        adminStats: adminStatsQ.data ?? null,
        purchaseProduct,
        purchaseCart,
        initiateDeposit,
        markNotificationRead,
        markAllNotificationsRead,
        updateCustomerProfile,
        updateCustomerPrefs,
        createSupportTicket,
        sendMessage,
        deleteThreadMessages,
        createProduct,
        updateProduct,
        deleteProduct,
        addInventoryAccount,
        updateInventoryAccount,
        removeInventoryAccount,
        createCategory,
        updateCategory,
        togglePlatform,
        updateOrderStatus,
        toggleCustomerStatus,
        adjustCustomerWallet,
        sendPlatformAnnouncement,
        updateSettings,
        addStaffMember,
        updateStaffMember,
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) {
    throw new Error("useMarketplace must be used within a MarketplaceProvider");
  }
  return ctx;
}
