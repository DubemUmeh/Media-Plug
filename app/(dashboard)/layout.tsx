"use client";

import React from "react";
import {
  ArrowLeftRight,
  Bell,
  History,
  Home,
  Settings,
  ShoppingBag,
  Store,
  Wallet,
} from "lucide-react";
import { DashboardShell, type NavGroup } from "@/components/dashboard/dashboard-shell";
import { useMarketplace } from "@/lib/marketplace/store";

export default function CustomerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { notifications, orders, activeCustomer } = useMarketplace();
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
        { title: "Purchased Accounts", href: "/dashboard/account-history", icon: History },
        {
          title: "My Orders",
          href: "/dashboard/orders",
          icon: ShoppingBag,
          badge: pendingOrders > 0 ? pendingOrders : undefined,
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
    <DashboardShell area="customer" navGroups={navGroups}>
      {children}
    </DashboardShell>
  );
}
