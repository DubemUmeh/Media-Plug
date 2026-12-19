"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { adminAuthClient } from "@/lib/auth/admin-auth-client";
import type { LucideIcon } from "lucide-react";
import {
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  ShieldCheck,
  Store,
  Wallet,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { formatCurrency } from "@/lib/marketplace/format";
import { cn } from "@/lib/utils";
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
import { NotificationMenu } from "@/components/dashboard/notification-menu";
import { CartMenu } from "@/components/cart/cart-menu";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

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

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function buildBreadcrumbs(
  pathname: string,
  area: "customer" | "admin",
  names?: Map<string, string>
) {
  const segments = pathname.split("/").filter(Boolean);
  const crumbs: { label: string; href: string }[] = [];
  let acc = "";
  for (const seg of segments) {
    acc += `/${seg}`;
    // Dynamic segments ([id]) resolve to the entity's display name
    // (customer name, order reference, product title, handle, …)
    // instead of showing the raw id in the breadcrumb.
    const label =
      seg === "dashboard"
        ? "Customer"
        : seg === "admin"
          ? "Admin"
          : (names?.get(seg) ??
            seg.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()));
    crumbs.push({
      label,
      href: acc === "/dashboard" && area === "customer" ? "/dashboard/home" : acc,
    });
  }
  return crumbs;
}

const SIDEBAR_WIDTH_KEY = "dashboard-sidebar-width";
const SIDEBAR_MIN = 208;
const SIDEBAR_MAX = 384;
const SIDEBAR_DEFAULT = 256;

const clampSidebarWidth = (w: number) =>
  Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, w));

function readSavedSidebarWidth(): number {
  if (typeof window === "undefined") return SIDEBAR_DEFAULT;
  const saved = Number(window.localStorage.getItem(SIDEBAR_WIDTH_KEY));
  return saved >= SIDEBAR_MIN && saved <= SIDEBAR_MAX ? saved : SIDEBAR_DEFAULT;
}

function subscribeSidebarWidth(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

function persistSidebarWidthToStorage(width: number) {
  window.localStorage.setItem(SIDEBAR_WIDTH_KEY, String(clampSidebarWidth(width)));
  // Same-tab writes don't fire `storage` — notify subscribers manually.
  window.dispatchEvent(new StorageEvent("storage"));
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
  const {
    activeCustomer,
    settings,
    signOutCustomer,
    signOutAdmin,
    customers,
    orders,
    products,
    inventory,
    transactions,
    payments,
  } = useMarketplace();
  const [mobileOpen, setMobileOpen] = useState(false);
  // Large screens: sidebar starts open and can be collapsed from the header
  // toggle, same open/close behaviour as the mobile drawer.
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const savedSidebarWidth = useSyncExternalStore(
    subscribeSidebarWidth,
    readSavedSidebarWidth,
    () => SIDEBAR_DEFAULT
  );
  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const sidebarWidth = dragWidth ?? savedSidebarWidth;

  const persistSidebarWidth = (width: number) => {
    persistSidebarWidthToStorage(width);
  };

  const startSidebarResize = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = sidebarWidth;
    let currentWidth = startWidth;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    const onMove = (ev: PointerEvent) => {
      currentWidth = clampSidebarWidth(startWidth + ev.clientX - startX);
      setDragWidth(currentWidth);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      setDragWidth(null);
      persistSidebarWidthToStorage(currentWidth);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const isAdmin = area === "admin";
  const breadcrumbNames = (() => {
    const names = new Map<string, string>();
    for (const c of customers) names.set(c.id, c.name);
    for (const o of orders) names.set(o.id, o.reference);
    for (const p of products)
      names.set(p.id, p.title.length > 32 ? `${p.title.slice(0, 32)}…` : p.title);
    for (const i of inventory) names.set(i.id, i.handle);
    for (const t of transactions) names.set(t.id, t.reference);
    for (const p of payments) names.set(p.id, p.paymentRef);
    return names;
  })();
  const crumbs = buildBreadcrumbs(pathname, area, breadcrumbNames);

  const { data: adminSession } = adminAuthClient.useSession();
  const adminUser = adminSession?.user as
    | { name?: string; email?: string; role?: string }
    | undefined;
  const displayName = isAdmin ? (adminUser?.name ?? "Administrator") : activeCustomer.name;
  const displayEmail = isAdmin ? (adminUser?.email ?? "") : activeCustomer.email;
  const displayRole = isAdmin
    ? adminUser?.role === "super_admin"
      ? "Super Admin"
      : "Administrator"
    : "Customer Account";

  const isActiveRoute = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    if (item.href === "/admin" || item.href === "/dashboard/home") {
      return pathname === item.href;
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    const toastId = toast.loading("Signing out...");
    try {
      // End only this area's identity domain — the other domain's session
      // (e.g. customer while signed out of the admin console) stays valid.
      if (isAdmin) await signOutAdmin();
      else await signOutCustomer();
      toast.success("Signed out successfully", { id: toastId });
      router.push(isAdmin ? "/admin/login" : "/login");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to sign out.";
      toast.error(msg, { id: toastId });
      setSigningOut(false);
    }
  };

  const sidebar = (
    <aside
      aria-label={isAdmin ? "Admin navigation" : "Dashboard navigation"}
      className={cn(
        "fixed top-0 left-0 z-50 flex h-full w-64 flex-col border-r transition-transform duration-300 lg:w-(--sidebar-width) lg:z-auto",
        isAdmin
          ? "border-white/10 bg-foreground text-background"
          : "border-[#0B4B5A] bg-linear-to-b from-[#063944] via-[#0B4B5A] to-[#0E5E6F] text-white",
        mobileOpen ? "translate-x-0" : "-translate-x-full",
        desktopOpen ? "lg:translate-x-0" : "lg:-translate-x-full"
      )}
    >
      {/* Logo */}
      <div
        className={cn(
          "flex items-center justify-between border-b px-5 py-5",
          isAdmin ? "border-white/10" : "border-white/15"
        )}
      >
        <Link
          href={isAdmin ? "/admin" : "/dashboard/home"}
          className="flex items-center gap-2.5"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#FF6B00] text-white shadow-glow">
            <Zap className="size-4" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span
              className={cn(
                "font-heading text-lg leading-tight font-bold tracking-tight",
                isAdmin ? "text-background" : "text-white"
              )}
            >
              MediaPlugs
            </span>
            <span
              className={cn(
                "text-[10px] font-semibold tracking-[0.14em] uppercase",
                isAdmin ? "text-background/60" : "text-white/60"
              )}
            >
              {isAdmin ? "Admin Console" : "Media Plug Portal"}
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className={cn(
            "rounded-lg p-1 transition-colors lg:hidden",
            isAdmin
              ? "text-background/60 hover:bg-card/10 hover:text-background"
              : "text-white/70 hover:bg-white/10 hover:text-white"
          )}
        >
          <X className="size-5" />
        </button>
      </div>

      {/* User card */}
      <div
        className={cn(
          "border-b px-4 py-4",
          isAdmin ? "border-white/10" : "border-white/15"
        )}
      >
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors",
                  isAdmin
                    ? "bg-card/10 hover:bg-card/15"
                    : "bg-white/10 hover:bg-white/15"
                )}
              />
            }
          >
            <Avatar className="size-9">
              <AvatarFallback
                className={cn(
                  "text-sm font-semibold",
                  isAdmin
                    ? "bg-brand text-white"
                    : "bg-[#FF6B00] text-white"
                )}
              >
                {isAdmin ? initials(adminUser?.name ?? "Admin") : initials(activeCustomer.name)}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0 flex-1">
              <span
                className={cn(
                  "block truncate text-sm font-semibold",
                  isAdmin ? "text-white" : "text-white"
                )}
              >
                {displayName}
              </span>
              <span
                className={cn(
                  "block truncate text-xs",
                  isAdmin ? "text-background/60" : "text-white/60"
                )}
              >
                {displayEmail}
              </span>
            </span>
            <ChevronDown
              className={cn(
                "size-3.5 shrink-0",
                isAdmin ? "text-background/50" : "text-white/60"
              )}
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="bottom" className="w-60">
            <DropdownMenuLabel>{displayRole}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {isAdmin ? (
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
            ) : (
              <>
                <DropdownMenuItem render={<Link href="/dashboard/settings/profile" />}>
                  Profile &amp; Account
                </DropdownMenuItem>
                <DropdownMenuItem render={<Link href="/dashboard/wallet" />}>
                  Wallet ({formatCurrency(activeCustomer.walletBalance)})
                </DropdownMenuItem>
                <DropdownMenuItem render={<Link href="/dashboard/settings/security" />}>
                  Security &amp; Sessions
                </DropdownMenuItem>
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" disabled={signingOut} onClick={handleSignOut}>
              <LogOut className="size-3.5" />
              {signingOut ? "Signing out..." : "Sign Out"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Nav */}
      <nav className="scrollbar-cruise flex-1 space-y-4 overflow-y-auto px-3 py-4">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p
              className={cn(
                "px-3 pb-1.5 text-[10px] font-semibold tracking-[0.14em] uppercase",
                isAdmin ? "text-background/45" : "text-white/45"
              )}
            >
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const active = isActiveRoute(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                      isAdmin
                        ? active
                          ? "bg-brand text-white"
                          : "text-background/60 hover:bg-card/10 hover:text-white"
                        : active
                          ? "bg-[#FF6B00] text-white shadow-card"
                          : "text-white/70 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    <item.icon
                      className={cn(
                        "size-4 shrink-0",
                        isAdmin
                          ? active
                            ? "text-white"
                            : "text-background/45 group-hover:text-background/80"
                          : active
                            ? "text-white"
                            : "text-white/45 group-hover:text-white/80"
                      )}
                    />
                    <span className="truncate">{item.title}</span>
                    {item.badge !== undefined ? (
                      <span
                        className={cn(
                          "ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                          isAdmin
                            ? "bg-card/20 text-white"
                            : active
                              ? "bg-white/25 text-white"
                              : "bg-white/15 text-white"
                        )}
                      >
                        {item.badge}
                      </span>
                    ) : active ? (
                      <ChevronRight
                        className={cn(
                          "ml-auto size-3",
                          isAdmin ? "text-white/70" : "text-white/70"
                        )}
                      />
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer — Sign Out (also available from the profile menu above) */}
      <div
        className={cn(
          "border-t px-3 py-4",
          isAdmin ? "border-white/10" : "border-white/15"
        )}
      >
        <AlertDialog>
          <AlertDialogTrigger
            render={
              <button
                type="button"
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                  isAdmin
                    ? "text-background/60 hover:bg-red-900/40 hover:text-red-300"
                    : "text-white/70 hover:bg-[#FA5A15]/20 hover:text-white"
                )}
              />
            }
          >
            <LogOut className="size-4" />
            Sign Out
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {isAdmin ? "Sign out of admin?" : "Sign out of MediaPlugs?"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                You will be returned to the login screen. Any unsaved changes on
                this page will be lost.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={signingOut}>Cancel</AlertDialogCancel>
              <AlertDialogAction disabled={signingOut} onClick={handleSignOut}>
                {signingOut ? "Signing out..." : "Sign Out"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {/* Resize handle (large screens only) */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize sidebar"
        aria-valuenow={sidebarWidth}
        tabIndex={0}
        onPointerDown={startSidebarResize}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            persistSidebarWidth(sidebarWidth + 16);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            persistSidebarWidth(sidebarWidth - 16);
          }
        }}
        className="absolute inset-y-0 right-0 z-10 hidden w-2.5 cursor-col-resize touch-none outline-none hover:bg-white/10 focus-visible:bg-white/15 lg:block"
      >
        <span className="absolute top-1/2 right-0.75 h-10 w-1 -translate-y-1/2 rounded-full bg-white/25" />
      </div>
    </aside>
  );

  return (
    <div
      style={{ "--sidebar-width": `${sidebarWidth}px` } as React.CSSProperties}
      className={cn(
        "cruise-dashboard min-h-screen",
        isAdmin ? "bg-sand/45" : "bg-background"
      )}
    >
      {/* Mobile overlay */}
      {mobileOpen ? (
        <div
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px] lg:hidden"
        />
      ) : null}

      {sidebar}

      <div className={cn("min-w-0", desktopOpen ? "lg:pl-(--sidebar-width)" : "lg:pl-0")}>
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#D9D9D9] bg-background/85 px-4 py-3 backdrop-blur">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth >= 1024) setDesktopOpen((v) => !v);
                else setMobileOpen((v) => !v);
              }}
              aria-label="Toggle navigation"
              aria-expanded={desktopOpen}
              className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Menu className="size-5" />
            </button>
            <Breadcrumb className="hidden min-w-0 lg:block">
              <BreadcrumbList>
                {crumbs.map((c, idx) => {
                  const isLast = idx === crumbs.length - 1;
                  return (
                    <React.Fragment key={c.href + idx}>
                      <BreadcrumbItem>
                        {isLast ? (
                          <BreadcrumbPage className="truncate">
                            {c.label}
                          </BreadcrumbPage>
                        ) : (
                          <BreadcrumbLink asChild>
                            <Link href={c.href}>{c.label}</Link>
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
            {isAdmin ? (
              <span className="hidden items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand sm:inline-flex">
                <ShieldCheck className="size-3.5" />
                Admin Panel
              </span>
            ) : (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  className="hidden sm:inline-flex"
                  render={<Link href="/dashboard/wallet" />}
                >
                  <Wallet className="size-3.5 text-brand" />
                  <span className="tabular-nums">
                    {formatCurrency(activeCustomer.walletBalance)}
                  </span>
                </Button>
                <Button
                  variant="brand"
                  size="sm"
                  className="hidden md:inline-flex"
                  render={<Link href="/dashboard/shop" />}
                >
                  <Store className="size-3.5" />
                  Marketplace
                </Button>
                <CartMenu />
              </>
            )}

            <NotificationMenu area={area} />
          </div>
        </header>

        {/* Page content */}
        <main className="min-w-0 p-4 sm:p-6 lg:p-8">
          <div
            key={pathname}
            className="mx-auto w-full min-w-0 max-w-7xl animate-in fade-in slide-in-from-bottom-2 duration-300"
          >
            {area === "customer" && settings.maintenance.enabled ? (
              <Alert className="mb-5 border-[#FDE68A] bg-[#FFFBEB] text-[#713F12]">
                <Wrench className="size-4 text-[#B45309]" />
                <AlertTitle>Scheduled Platform Maintenance</AlertTitle>
                <AlertDescription>
                  {settings.maintenance.message}
                </AlertDescription>
              </Alert>
            ) : null}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
