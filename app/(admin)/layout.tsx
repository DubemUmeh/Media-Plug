"use client";

import React, { Suspense } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Boxes,
  CreditCard,
  FolderTree,
  LayoutDashboard,
  MessageSquare,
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
  return (
    <Suspense fallback={<div className="min-h-screen bg-sand/45" />}>
      <AdminDashboardContent>{children}</AdminDashboardContent>
    </Suspense>
  );
}

function AdminDashboardContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { orders, notifications } = useMarketplace();
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) {
    return <>{children}</>;
  }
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
        {
          title: "Messages",
          href: "/admin/messages",
          icon: MessageSquare,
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
