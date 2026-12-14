"use client";

import React from "react";
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Boxes,
  CreditCard,
  FolderTree,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  Users,
  Wallet,
} from "lucide-react";
import { DashboardShell, type NavGroup } from "@/components/dashboard/dashboard-shell";
import { AdminRoleGuard } from "@/components/dashboard/role-guard";
import { useMarketplace } from "@/lib/marketplace/store";

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { orders, notifications } = useMarketplace();
  const pendingCount = orders.filter(
    (o) => o.orderStatus === "pending" || o.orderStatus === "processing"
  ).length;
  const unreadAdmin = notifications.filter(
    (n) => !n.read && (n.audience === "admin" || n.audience === "all")
  ).length;

  const navGroups: NavGroup[] = [
    {
      label: "Operations",
      items: [
        { title: "Overview", href: "/admin", icon: LayoutDashboard, exact: true },
        { title: "Products", href: "/admin/products", icon: Package },
        { title: "Account Inventory", href: "/admin/inventory", icon: Boxes },
        { title: "Categories", href: "/admin/categories", icon: FolderTree },
        {
          title: "Orders",
          href: "/admin/orders",
          icon: ShoppingCart,
          badge: pendingCount > 0 ? pendingCount : undefined,
        },
      ],
    },
    {
      label: "Customers & Finance",
      items: [
        { title: "Customers", href: "/admin/customers", icon: Users },
        { title: "Wallets", href: "/admin/wallets", icon: Wallet },
        { title: "Transactions", href: "/admin/transactions", icon: ArrowLeftRight },
        { title: "Payments", href: "/admin/payments", icon: CreditCard },
      ],
    },
    {
      label: "System",
      items: [
        { title: "Reports & Analytics", href: "/admin/reports", icon: BarChart3 },
        {
          title: "Notifications",
          href: "/admin/notifications",
          icon: Bell,
          badge: unreadAdmin > 0 ? unreadAdmin : undefined,
        },
        { title: "Platform Settings", href: "/admin/settings", icon: Settings },
      ],
    },
  ];

  return (
    <AdminRoleGuard>
      <DashboardShell area="admin" navGroups={navGroups}>
        {children}
      </DashboardShell>
    </AdminRoleGuard>
  );
}
