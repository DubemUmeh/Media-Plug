"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  Bell,
  ChevronDown,
  LogOut,
  ShieldCheck,
  Store,
  Wallet,
  Wrench,
} from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatCurrency } from "@/lib/marketplace/format";
import { Mark } from "@/components/landing/social-icon";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  badge?: string | number;
  exact?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

function buildBreadcrumbs(pathname: string, area: "customer" | "admin") {
  const segments = pathname.split("/").filter(Boolean);
  const crumbs: { label: string; href: string }[] = [];
  let acc = "";
  for (const seg of segments) {
    acc += `/${seg}`;
    const label =
      seg === "dashboard"
        ? "Customer"
        : seg === "admin"
        ? "Admin"
        : seg.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    crumbs.push({
      label,
      href: acc === "/dashboard" && area === "customer" ? "/dashboard/home" : acc,
    });
  }
  return crumbs;
}

export function DashboardShell({
  area,
  navGroups,
  children,
}: {
  area: "customer" | "admin";
  navGroups: NavGroup[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { activeCustomer, notifications, settings, signOut } = useMarketplace();

  const unreadCount = notifications.filter(
    (n) => !n.read && (n.audience === area || n.audience === "all")
  ).length;

  const crumbs = buildBreadcrumbs(pathname, area);

  const isActiveRoute = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    if (item.href === "/admin" || item.href === "/dashboard/home") {
      return pathname === item.href;
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon" className="border-r border-[#E6DFD5] bg-gradient-to-b from-[#FCFBF9] via-[#F8F5F0] to-[#F2EDE4]">
        <SidebarHeader className="border-b border-sidebar-border px-3 py-3">
          <Link
            href={area === "admin" ? "/admin" : "/dashboard/home"}
            className="flex items-center gap-2.5 overflow-hidden"
          >
            <span className="flex size-8 shrink-0 items-center justify-center border border-sidebar-border bg-card p-1.5">
              <Mark />
            </span>
            <div className="flex min-w-0 flex-col group-data-[collapsible=icon]:hidden">
              <span className="truncate font-heading text-sm font-semibold tracking-wider text-sidebar-foreground uppercase">
                MediaPlugs
              </span>
              <span className="truncate text-[10px] font-semibold tracking-widest text-muted-foreground uppercase">
                {area === "admin" ? "Operations Console" : "Media Plug Portal"}
              </span>
            </div>
          </Link>
        </SidebarHeader>

        <SidebarContent>
          {navGroups.map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => {
                    const active = isActiveRoute(item);
                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton
                          isActive={active}
                          tooltip={item.title}
                          nativeButton={false}
                          className={
                            active
                              ? "border-l-2 border-[oklch(65.33%_0.2227_34.41)] bg-sidebar-ring/85 font-semibold text-[oklch(65.33%_0.2227_34.41)] hover:bg-sidebar-ring hover:text-[oklch(65.33%_0.2227_34.41)]"
                              : "text-foreground/80 hover:bg-[#EFEAE2] hover:text-[oklch(65.33%_0.2227_34.41)]"
                          }
                          render={<Link href={item.href} />}
                        >
                          <item.icon className="size-4" />
                          <span>{item.title}</span>
                        </SidebarMenuButton>
                        {item.badge !== undefined ? (
                          <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>
                        ) : null}
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border p-2">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <SidebarMenuButton
                  size="lg"
                  className="w-full justify-between"
                />
              }
            >
              <div className="flex items-center gap-2.5 overflow-hidden">
                <Avatar className="size-7 rounded-none border border-sidebar-border">
                  <AvatarFallback className="rounded-none bg-primary text-[11px] font-semibold text-primary-foreground">
                    {area === "admin" ? "TA" : "AO"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-col text-left group-data-[collapsible=icon]:hidden">
                  <span className="truncate text-xs font-semibold text-foreground">
                    {area === "admin" ? "Tunde Adeyemi" : activeCustomer.name}
                  </span>
                  <span className="truncate text-[11px] text-muted-foreground">
                    {area === "admin" ? "Super Admin" : activeCustomer.email}
                  </span>
                </div>
              </div>
              <ChevronDown className="size-3.5 text-muted-foreground group-data-[collapsible=icon]:hidden" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="top" className="w-56">
              <DropdownMenuLabel>
                {area === "admin" ? "Administrator Session" : "Customer Account"}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {area === "customer" ? (
                <>
                  <DropdownMenuItem render={<Link href="/dashboard/settings/profile" />}>
                    Profile & Account
                  </DropdownMenuItem>
                  <DropdownMenuItem render={<Link href="/dashboard/wallet" />}>
                    Wallet ({formatCurrency(activeCustomer.walletBalance)})
                  </DropdownMenuItem>
                  <DropdownMenuItem render={<Link href="/dashboard/settings/security" />}>
                    Security & Sessions
                  </DropdownMenuItem>
                </>
              ) : (
                <>
                  <DropdownMenuItem render={<Link href="/admin/settings/general" />}>
                    Platform Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem render={<Link href="/admin/settings/security" />}>
                    Admin Security
                  </DropdownMenuItem>
                  <DropdownMenuItem render={<Link href="/dashboard/home" />}>
                    View Customer Portal
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  signOut();
                  router.push("/login");
                }}
              >
                <LogOut className="size-3.5" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset className="min-h-screen bg-[#F3EFE8] text-foreground dark:bg-background">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#E4DDD2] bg-card/95 px-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)] backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <SidebarTrigger />
            <Breadcrumb className="hidden sm:block">
              <BreadcrumbList>
                {crumbs.map((c, idx) => {
                  const isLast = idx === crumbs.length - 1;
                  return (
                    <React.Fragment key={c.href + idx}>
                      <BreadcrumbItem>
                        {isLast ? (
                          <BreadcrumbPage>{c.label}</BreadcrumbPage>
                        ) : (
                          <BreadcrumbLink render={<Link href={c.href} />}>
                            {c.label}
                          </BreadcrumbLink>
                        )}
                      </BreadcrumbItem>
                      {!isLast ? <BreadcrumbSeparator /> : null}
                    </React.Fragment>
                  );
                })}
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <div className="flex items-center gap-2">
            {area === "customer" ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  className="hidden border-[#F3CFC0] bg-[#FFF5F0] font-semibold text-[oklch(55%_0.20_34.41)] hover:bg-[#FFEBE1] sm:inline-flex"
                  render={<Link href="/dashboard/wallet" />}
                >
                  <Wallet className="size-3.5 text-[oklch(65.33%_0.2227_34.41)]" />
                  <span className="tabular-nums">
                    {formatCurrency(activeCustomer.walletBalance)}
                  </span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="hidden md:inline-flex"
                  render={<Link href="/dashboard/shop" />}
                >
                  <Store className="size-3.5" />
                  Marketplace
                </Button>
              </>
            ) : (
              <span className="hidden items-center gap-1.5 border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-emerald-700 uppercase sm:inline-flex">
                <ShieldCheck className="size-3.5" />
                Admin Clearance
              </span>
            )}

            <Button
              variant="outline"
              size="icon-sm"
              className="relative"
              render={
                <Link
                  href={area === "admin" ? "/admin/notifications" : "/dashboard/notifications"}
                />
              }
            >
              <Bell className="size-4" />
              {unreadCount > 0 ? (
                <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center bg-primary text-[10px] font-semibold text-primary-foreground">
                  {unreadCount}
                </span>
              ) : null}
              <span className="sr-only">Notifications</span>
            </Button>
          </div>
        </header>

        <div className="flex-1 p-4 sm:p-6">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
            {area === "customer" && settings.maintenance.enabled ? (
              <Alert className="border-amber-500/40 bg-card text-foreground">
                <Wrench className="size-4 text-amber-700" />
                <AlertTitle>Scheduled Platform Maintenance</AlertTitle>
                <AlertDescription>{settings.maintenance.message}</AlertDescription>
              </Alert>
            ) : null}
            {children}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
