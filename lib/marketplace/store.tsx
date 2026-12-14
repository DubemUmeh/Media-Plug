"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  INITIAL_CATEGORIES,
  INITIAL_CUSTOMERS,
  INITIAL_INVENTORY,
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
import type {
  Category,
  Customer,
  DeliveryStatus,
  InventoryAccount,
  MarketplaceNotification,
  Order,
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
const ROLE_STORAGE_KEY = "MediaPlugs_session_role";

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
  signInAsAdmin: (email: string, password: string) => { ok: boolean; error?: string };
  signInAsCustomer: () => void;
  signOut: () => void;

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
  supportTickets: SupportTicket[];
  staff: StaffMember[];
  settings: PlatformSettingsState;
  customerPrefs: CustomerPreferences;

  // Customer actions
  purchaseProduct: (productId: string) => { ok: boolean; orderId?: string; error?: string };
  initiateDeposit: (
    amount: number,
    provider: PaymentProvider
  ) => { ok: boolean; payment?: PaymentRecord; error?: string };
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (audience: "customer" | "admin") => void;
  updateCustomerProfile: (data: { name: string; email: string; phone: string }) => void;
  updateCustomerPrefs: (patch: Partial<CustomerPreferences>) => void;
  createSupportTicket: (data: { subject: string; category: string; message: string }) => void;

  // Admin actions
  createProduct: (product: Omit<Product, "id" | "createdAt">) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => { ok: boolean; error?: string };
  addInventoryAccount: (account: Omit<InventoryAccount, "id" | "addedAt">) => InventoryAccount;
  updateInventoryAccount: (id: string, patch: Partial<InventoryAccount>) => void;
  removeInventoryAccount: (id: string) => { ok: boolean; error?: string };
  createCategory: (data: { name: string; slug: string; description: string }) => void;
  updateCategory: (id: string, patch: Partial<Category>) => void;
  togglePlatform: (id: PlatformId) => void;
  updateOrderStatus: (
    orderId: string,
    orderStatus: OrderStatus,
    deliveryStatus: DeliveryStatus,
    note?: string
  ) => void;
  toggleCustomerStatus: (customerId: string) => void;
  adjustCustomerWallet: (data: {
    customerId: string;
    amount: number;
    direction: "credit" | "debit";
    reason: string;
    authorizedBy: string;
  }) => { ok: boolean; error?: string };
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

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(ROLE_STORAGE_KEY);
      if (saved === "admin" || saved === "customer") {
        setRole(saved);
      }
    } catch {
      // Ignore storage access errors in restricted contexts
    }
  }, []);

  const persistRole = (next: UserRole) => {
    setRole(next);
    try {
      window.sessionStorage.setItem(ROLE_STORAGE_KEY, next);
    } catch {
      // Ignore
    }
  };

  const signInAsAdmin = (email: string, password: string) => {
    if (!email.trim().toLowerCase().endsWith("@MediaPlugs.io") || password.trim().length < 4) {
      return {
        ok: false,
        error: "Invalid administrator credentials. Use an authorized @MediaPlugs.io admin account.",
      };
    }
    persistRole("admin");
    return { ok: true };
  };

  const signInAsCustomer = () => {
    persistRole("customer");
  };

  const signOut = () => {
    persistRole("customer");
  };

  const activeCustomer = useMemo(
    () => customers.find((c) => c.id === ACTIVE_CUSTOMER_ID) ?? customers[0],
    [customers]
  );

  const purchaseProduct = (productId: string) => {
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
              availability: nextStock === 0 ? "sold_out" : nextStock === 1 ? "low_stock" : "available",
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

  const initiateDeposit = (amount: number, provider: PaymentProvider) => {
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

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = (audience: "customer" | "admin") => {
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

  const createProduct = (data: Omit<Product, "id" | "createdAt">) => {
    const newProduct: Product = {
      ...data,
      id: `prod-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
    };
    setProducts((prev) => [newProduct, ...prev]);
    return newProduct;
  };

  const updateProduct = (id: string, patch: Partial<Product>) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const deleteProduct = (id: string) => {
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
    return created;
  };

  const updateInventoryAccount = (id: string, patch: Partial<InventoryAccount>) => {
    setInventory((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const removeInventoryAccount = (id: string) => {
    const unit = inventory.find((a) => a.id === id);
    if (!unit) return { ok: false, error: "Inventory account not found." };
    if (unit.status !== "available") {
      return { ok: false, error: "Only unsold, unreserved inventory accounts can be removed." };
    }
    setInventory((prev) => prev.filter((a) => a.id !== id));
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

  const updateOrderStatus = (
    orderId: string,
    orderStatus: OrderStatus,
    deliveryStatus: DeliveryStatus,
    note?: string
  ) => {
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

  const adjustCustomerWallet = (data: {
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
        isAdminAuthenticated: role === "admin",
        signInAsAdmin,
        signInAsCustomer,
        signOut,
        activeCustomer,
        platforms,
        categories,
        products,
        inventory,
        customers,
        orders,
        transactions,
        payments,
        notifications,
        supportTickets,
        staff,
        settings,
        customerPrefs,
        purchaseProduct,
        initiateDeposit,
        markNotificationRead,
        markAllNotificationsRead,
        updateCustomerProfile,
        updateCustomerPrefs,
        createSupportTicket,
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
