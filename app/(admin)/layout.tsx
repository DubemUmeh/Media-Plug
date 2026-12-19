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
  Landmark,
  MessageSquare,
  Package,
  Settings,
  ShoppingCart,
  Users,
  Wallet,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { DashboardShell, type NavGroup } from "@/components/dashboard/dashboard-shell";
import { AdminRoleGuard } from "@/components/dashboard/role-guard";
import { useMarketplace } from "@/lib/marketplace/store";
import { apiFetch } from "@/lib/api-client";
import { useMessageEvents } from "@/hooks/use-message-events";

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
  const { orders, notifications, isAdminAuthenticated } = useMarketplace();
  const isLoginPath = pathname === "/admin/login" || pathname.startsWith("/admin/login/");
  // Unread incoming messages (customer-sent) for the sidebar Messages badge.
  const unreadMessagesQ = useQuery({
    queryKey: ["messages-unread", "admin"],
    enabled: isAdminAuthenticated && !isLoginPath,
    refetchOnWindowFocus: true,
    refetchInterval: 30_000,
    queryFn: () =>
      apiFetch<{ total: number }>("/api/messages?unread=1", { headers: { "x-mp-area": "admin" } }),
  });
  useMessageEvents("admin", isAdminAuthenticated && !isLoginPath);
  const unreadMessages = unreadMessagesQ.data?.total ?? 0;
  if (isLoginPath) {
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
          badge: unreadMessages > 0 ? unreadMessages : undefined,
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
        { title: "Admin Wallet", href: "/admin/admin-wallet", icon: Landmark },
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
