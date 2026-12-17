"use client";

import React, { Suspense } from "react";
import {
  ArrowLeftRight,
  Bell,
  History,
  Home,
  MessageSquare,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Store,
  Wallet,
} from "lucide-react";
import { DashboardShell, type NavGroup } from "@/components/dashboard/dashboard-shell";
import { CartHydrator } from "@/components/cart/cart-hydrator";
import { useMarketplace } from "@/lib/marketplace/store";
import { useCartCount } from "@/lib/cart/store";

export default function CustomerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { notifications, orders, activeCustomer } = useMarketplace();
  const cartCount = useCartCount();
  const unreadCount = notifications.filter(
    (n) => !n.read && (n.audience === "customer" || n.audience === "all")
  ).length;
  const pendingOrders = orders.filter(
    (o) =>
      o.customerId === activeCustomer.id &&
      (o.orderStatus === "pending" || o.orderStatus === "processing")
  ).length;

  const navGroups: NavGroup[] = [
    {
      label: "Marketplace",
      items: [
        { title: "Overview", href: "/dashboard/home", icon: Home, exact: true },
        { title: "Account Shop", href: "/dashboard/shop", icon: Store },
        { title: "Cart", href: "/dashboard/cart", icon: ShoppingCart, badge: cartCount > 0 ? cartCount : undefined },
        { title: "Purchased Accounts", href: "/dashboard/account-history", icon: History },
        {
          title: "My Orders",
          href: "/dashboard/orders",
          icon: ShoppingBag,
          badge: pendingOrders > 0 ? pendingOrders : undefined,
        },
        {
          title: "Messages",
          href: "/dashboard/messages",
          icon: MessageSquare,
        },
      ],
    },
    {
      label: "Finance & Wallet",
      items: [
        { title: "Wallet", href: "/dashboard/wallet", icon: Wallet },
        { title: "Transactions", href: "/dashboard/transactions", icon: ArrowLeftRight },
      ],
    },
    {
      label: "Account",
      items: [
        {
          title: "Notifications",
          href: "/dashboard/notifications",
          icon: Bell,
          badge: unreadCount > 0 ? unreadCount : undefined,
        },
        { title: "Settings", href: "/dashboard/settings", icon: Settings },
      ],
    },
  ];

  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <CartHydrator />
      <DashboardShell area="customer" navGroups={navGroups}>
        {children}
      </DashboardShell>
    </Suspense>
  );
}
