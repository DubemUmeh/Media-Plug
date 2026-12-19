"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle, ArrowDownToLine, Banknote, Building2, CreditCard, Globe2,
  Landmark, Loader2, RefreshCw, RotateCcw, Search, ShieldCheck, Webhook, Wallet,
} from "lucide-react";
import { apiFetch, newIdempotencyKey } from "@/lib/api-client";
import { formatDateTime } from "@/lib/marketplace/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

/* ---------- helpers ---------- */

/** Currency-aware money formatting; Bachs amounts are decimal strings in their own currency. */
function money(amount: string | number | null | undefined, currency: string | null | undefined) {
  if (amount === null || amount === undefined || amount === "") return "—";
  const n = Number(amount);
  if (!Number.isFinite(n)) return String(amount);
  const cur = (currency || "USD").toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency", currency: cur,
      minimumFractionDigits: cur === "NGN" ? 2 : 2, maximumFractionDigits: 2,
    }).format(n);
  } catch {
    return `${n.toLocaleString()} ${cur}`;
  }
}

function useBachsQuery<T>(key: string[], path: string, enabled = true) {
  return useQuery<T>({
    queryKey: ["bachs-admin", ...key],
    queryFn: () => apiFetch<T>(path),
    enabled,
    retry: 1,
    staleTime: 30_000,
  });
}

function DataState({ q, children }: { q: { isPending: boolean; error: unknown }; children: React.ReactNode }) {
  if (q.isPending) return <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Loading live Bachs data…</div>;
  if (q.error) return (
    <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
      <div><p className="font-semibold">Bachs request failed</p><p className="text-muted-foreground">{q.error instanceof Error ? q.error.message : "Unknown error"}</p></div>
    </div>
  );
  return <>{children}</>;
}

function Empty({ label }: { label: string }) {
  return <p className="py-8 text-center text-sm text-muted-foreground">{label}</p>;
}

function Pager({ page, hasMore, onPage }: { page: number; hasMore: boolean; onPage: (p: number) => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 text-xs text-muted-foreground">
      <span>Page {page + 1}</span>
      <div className="flex gap-2">
        <Button size="xs" variant="outline" disabled={page === 0} onClick={() => onPage(Math.max(0, page - 1))}>Previous</Button>
        <Button size="xs" variant="outline" disabled={!hasMore} onClick={() => onPage(page + 1)}>Next</Button>
      </div>
    </div>
  );
}

function Kpi({ label, value, hint, icon: Icon }: { label: string; value: string; hint?: string; icon?: React.ComponentType<{ className?: string }> }) {
  return (
    <Card size="sm" className="border border-border/70">
      <CardContent className="space-y-1">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{label}</span>{Icon ? <Icon className="size-4" /> : null}
        </div>
        <p className="text-xl font-bold tabular-nums">{value}</p>
        {hint ? <p className="text-[11px] text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}

/* ---------- types (only fields we display) ---------- */

interface Balance { currency: string; available_balance: string; pending_balance: string; held_for_disputes?: string }
interface BalancesResponse { account_id: string; balances: Balance[]; total_balance_usd: string }
interface Overview {
  configured: boolean; environment: "sandbox" | "production" | null;
  account: { id?: string; name?: string; country?: string; isActive?: boolean; balanceCurrencies: string[]; capabilities: string[] } | null;
  balances: BalancesResponse | null;
  recent: { payments: PaymentItem[]; payouts: PayoutItem[]; refunds: Record<string, unknown>[] } | null;
}
interface PaymentItem {
  id?: string | null; status: string; amount: string; currency: string; customer_name?: string; customer_email?: string;
  reference?: string | null; settlement_amount?: string | null; settlement_currency?: string | null; fee?: string | null;
  amount_paid?: string | null; amount_remaining?: string | null;
  transaction_date?: string | null; completed_at?: string | null; is_refundable?: boolean | null;
  payment_method?: { type?: string; brand?: string | null; last4?: string | null } | null;
}
interface PayoutItem { id: string; status: string; amount: string; currency: string; source_currency?: string | null; fee?: string | null; destination?: string | null; reference?: string | null; failure_reason?: string | null; created_at?: string | null; completed_at?: string | null }
interface Destination { id: string; name: string; type: string; currency: string; status: string; is_usable?: boolean; bank_name?: string | null; account_number?: string | null; wallet_address?: string | null; network?: string | null; phone_number?: string | null }
interface CustomerItem { customer_id?: string; id?: string; email?: string; name?: string | null; metadata?: Record<string, unknown>; created_at?: string }
interface SubscriptionItem { id: string; status: string; customer?: { email?: string | null; name?: string | null }; amount?: string; currency?: string; billing_cycle?: unknown; next_billed_at?: string | null; created_at?: string }
interface RefundItem { refund_id: string; charge_id: string; reference?: string | null; status: string; requested_amount: string; refunded_amount?: string | null; currency?: string | null; reason?: string | null; created_at?: string }
interface WebhookEventItem { event_id: string; event_type: string; entity_type?: string | null; entity_id?: string | null; created_at: string; attempts?: number; success?: number; failed?: number; last_attempt_status?: string | null; last_attempt_http_status?: number | null; last_attempt_error?: string | null; last_attempt_at?: string | null }
interface WebhookEndpoint { id: string; url?: string; status?: string; enabled_events?: string[] }
interface LogItem { id: string; method: string; path: string; status_code: number; ip_address?: string; api_key_id?: string; duration_ms?: number; created_at: string }

/* ---------- page ---------- */

const WALLET_TABS = [
  ["overview", "Overview"], ["wallets", "Wallets"], ["transactions", "Transactions"], ["customers", "Customers"],
  ["payouts", "Payouts"], ["subscriptions", "Subscriptions"], ["webhooks", "Webhooks"], ["logs", "API Logs"],
  ["refunds", "Refunds"], ["withdrawals", "Withdrawals"],
] as const;
const TAB_VALUES = new Set<string>(WALLET_TABS.map(([v]) => v));
// Legacy/alias deep links still resolve.
const TAB_ALIASES: Record<string, string> = { balances: "wallets", payments: "transactions", api: "logs", api_logs: "logs" };

export function AdminWalletDashboard() {
  // Tabs live in the URL (?tab=wallets) so a view can be linked, reloaded and
  // reached with the back button; the URL is only a view selector, never auth.
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const raw = searchParams.get("tab") ?? "";
  const requested = TAB_ALIASES[raw] ?? raw;
  const tab = TAB_VALUES.has(requested) ? requested : "overview";
  const setTab = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", value);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        eyebrow="Bachs Merchant Account"
        title="Admin Wallet"
        description="Live monitoring and management of the Media Plug Bachs account. Read-only listings come straight from Bachs; refunds and payouts are real money operations, requiring Super Admin and recorded in the audit log."
      />
      <Tabs value={tab} onValueChange={setTab} className="min-w-0 gap-4">
        <div className="sm:hidden">
          <Select value={tab} onValueChange={setTab}>
            <SelectTrigger aria-label="Select wallet section" className="w-full">
              <SelectValue placeholder="Select section" />
            </SelectTrigger>
            <SelectContent>
              {WALLET_TABS.map(([v, l]) => (
                <SelectItem key={v} value={v}>
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <TabsList className="hidden h-auto w-full flex-wrap justify-start sm:flex">
          {WALLET_TABS.map(([v, l]) => (
            <TabsTrigger key={v} value={v}>
              {l}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="overview"><OverviewTab /></TabsContent>
        <TabsContent value="wallets"><BalancesTab /></TabsContent>
        <TabsContent value="transactions"><TransactionsTab /></TabsContent>
        <TabsContent value="customers"><CustomersTab /></TabsContent>
        <TabsContent value="payouts"><PayoutsTab /></TabsContent>
        <TabsContent value="subscriptions"><SubscriptionsTab /></TabsContent>
        <TabsContent value="webhooks"><WebhooksTab /></TabsContent>
        <TabsContent value="logs"><LogsTab /></TabsContent>
        <TabsContent value="refunds"><RefundsTab /></TabsContent>
        <TabsContent value="withdrawals"><WithdrawalsTab /></TabsContent>
      </Tabs>
    </div>
  );
}

/* ---------- A. Overview ---------- */

function OverviewTab() {
  const q = useBachsQuery<Overview>(["overview"], "/api/admin/bachs/overview");
  return (
    <Card className="border border-border/70">
      <CardHeader>
        <CardTitle>Account Overview</CardTitle>
        <CardDescription>Balances, account capabilities and recent activity as reported by Bachs.</CardDescription>
      </CardHeader>
      <CardContent>
        <DataState q={q}>
          {q.data && !q.data.configured ? <Empty label="Bachs is not configured on the server (BACHS_API_KEY missing)." /> : null}
          {q.data?.configured && q.data.account ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <StatusBadge status={q.data.environment === "production" ? "live" : "sandbox"} />
                <span className="font-semibold">{q.data.account.name}</span>
                <code className="break-all rounded bg-muted px-1.5 py-0.5 text-xs">{q.data.account.id}</code>
                <span className="text-muted-foreground">{q.data.account.country}</span>
                <StatusBadge status={q.data.account.isActive ? "active" : "suspended"} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {(q.data.balances?.balances ?? []).map((b) => (
                  <Kpi key={b.currency} label={`${b.currency} available`} value={money(b.available_balance, b.currency)} hint={`Pending: ${money(b.pending_balance, b.currency)}`} icon={Wallet} />
                ))}
                <Kpi label="Total balance (USD)" value={money(q.data.balances?.total_balance_usd, "USD")} hint="Bachs' own USD conversion" icon={Globe2} />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {q.data.account.capabilities.map((c) => <span key={c} className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{c.replace(/_/g, " ")}</span>)}
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold">Recent Bachs payment records</p>
                <p className="mb-2 text-xs text-muted-foreground">Includes open/unpaid checkout records. Only rows with a paid amount represent collected money; balances above are the source of truth.</p>
                {(q.data.recent?.payments ?? []).length === 0 ? <Empty label="No payments yet on this account." /> : (
                  <Table>
                    <TableHeader><TableRow><TableHead>Payment</TableHead><TableHead>Customer</TableHead><TableHead>Amount</TableHead><TableHead>Paid</TableHead><TableHead>Status</TableHead><TableHead>Date</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {(q.data.recent?.payments ?? []).map((p, i) => (
                        <TableRow key={p.id ?? p.reference ?? `payment-${i}`}>
                          <TableCell className="font-mono text-xs">{p.id ?? "—"}</TableCell>
                          <TableCell className="text-xs">{p.customer_name || p.customer_email || "—"}</TableCell>
                          <TableCell className="tabular-nums">{money(p.amount, p.currency)}</TableCell>
                          <TableCell className="tabular-nums">{money(p.amount_paid ?? "0.00", p.currency)}</TableCell>
                          <TableCell><StatusBadge status={p.status} /></TableCell>
                          <TableCell className="text-xs text-muted-foreground">{p.transaction_date ? formatDateTime(p.transaction_date) : "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </div>
          ) : null}
        </DataState>
      </CardContent>
    </Card>
  );
}

/* ---------- B. Wallets and balances ---------- */

function BalancesTab() {
  const q = useBachsQuery<BalancesResponse>(["balances"], "/api/admin/bachs/balances");
  const overview = useBachsQuery<Overview>(["overview"], "/api/admin/bachs/overview");
  return (
    <Card className="border border-border/70">
      <CardHeader><CardTitle>Wallets & Balances</CardTitle><CardDescription>One wallet per currency, as exposed by the Bachs account. No figures are computed locally.</CardDescription></CardHeader>
      <CardContent>
        <DataState q={q}>
          <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Wallet className="size-4" /> Account wallet <code className="rounded bg-muted px-1.5 py-0.5">{q.data?.account_id}</code>
            {overview.data?.account?.isActive !== undefined ? <StatusBadge status={overview.data.account.isActive ? "active" : "suspended"} /> : null}
          </div>
          <Table>
            <TableHeader><TableRow><TableHead>Currency</TableHead><TableHead>Available</TableHead><TableHead>Pending</TableHead><TableHead>Held for disputes</TableHead></TableRow></TableHeader>
            <TableBody>
              {(q.data?.balances ?? []).map((b) => (
                <TableRow key={b.currency}>
                  <TableCell className="font-semibold">{b.currency}</TableCell>
                  <TableCell className="tabular-nums">{money(b.available_balance, b.currency)}</TableCell>
                  <TableCell className="tabular-nums">{money(b.pending_balance, b.currency)}</TableCell>
                  <TableCell className="tabular-nums">{money(b.held_for_disputes ?? "0", b.currency)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {(q.data?.balances ?? []).length === 0 ? <Empty label="The account exposes no balances yet." /> : null}
        </DataState>
      </CardContent>
    </Card>
  );
}

/* ---------- C. Transactions ---------- */

function TransactionsTab() {
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState("");
  const [detailId, setDetailId] = useState<string | null>(null);
  const path = `/api/admin/bachs/payments?page=${page + 1}&pageSize=20${status ? `&status=${status}` : ""}`;
  const q = useBachsQuery<{ items: PaymentItem[]; total: number; hasMore: boolean }>(["payments", path], path);
  const detail = useBachsQuery<{ payment: Record<string, unknown> }>(["payment", detailId ?? ""], `/api/admin/bachs/payments?id=${encodeURIComponent(detailId ?? "")}`, Boolean(detailId));
  // Our own deposit records, to link a Bachs payment back to this app's payment.
  const appPayments = useBachsQuery<{ id: string; paymentRef: string }[]>(["app-payments"], "/api/admin/payments");
  const appByRef = useMemo(() => new Map((appPayments.data ?? []).map((p) => [p.paymentRef, p.id])), [appPayments.data]);
  return (
    <Card className="border border-border/70">
      <CardHeader><CardTitle>Bachs Transactions</CardTitle><CardDescription>Incoming payments on the merchant account, newest first. Bachs&apos; API filters by status only (no date range), so date scoping is not offered here.</CardDescription></CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {["", "succeeded", "processing", "failed", "refunded", "partially_refunded", "expired"].map((s) => (
            <Button key={s || "all"} size="xs" variant={status === s ? "default" : "outline"} onClick={() => { setStatus(s); setPage(0); }}>{s ? s.replace(/_/g, " ") : "All"}</Button>
          ))}
        </div>
        <DataState q={q}>
          {(q.data?.items ?? []).length === 0 ? <Empty label="No payments match this filter." /> : (
            <Table>
              <TableHeader><TableRow><TableHead>Reference</TableHead><TableHead>Bachs ID</TableHead><TableHead>Customer</TableHead><TableHead>Amount</TableHead><TableHead>Paid</TableHead><TableHead>Method</TableHead><TableHead>Status</TableHead><TableHead>App payment</TableHead><TableHead>Date</TableHead><TableHead className="text-right">Details</TableHead></TableRow></TableHeader>
              <TableBody>
                {(q.data?.items ?? []).map((p) => (
                  <TableRow key={p.id ?? p.reference}>
                    <TableCell className="font-mono text-xs">{p.reference ?? "—"}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{p.id ?? "—"}</TableCell>
                    <TableCell className="text-xs">{p.customer_name || p.customer_email || "—"}</TableCell>
                    <TableCell className="tabular-nums">{money(p.amount, p.currency)}</TableCell>
                    <TableCell className="tabular-nums">{money(p.amount_paid ?? "0.00", p.currency)}</TableCell>
                    <TableCell className="text-xs">{p.payment_method?.type ?? "—"}{p.payment_method?.last4 ? ` ••${p.payment_method.last4}` : ""}</TableCell>
                    <TableCell><StatusBadge status={p.status} /></TableCell>
                    <TableCell className="text-xs">{p.reference && appByRef.has(p.reference) ? <a className="underline" href={`/admin/payments/${appByRef.get(p.reference)}`}>{p.reference}</a> : <span className="text-muted-foreground">External / none</span>}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{p.transaction_date ? formatDateTime(p.transaction_date) : "—"}</TableCell>
                    <TableCell className="text-right"><Button size="xs" variant="outline" disabled={!p.id} onClick={() => setDetailId(p.id ?? null)}>View</Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <Pager page={page} hasMore={Boolean(q.data?.hasMore)} onPage={setPage} />
        </DataState>
        {detailId ? (
          <div className="rounded-xl border border-border/70 p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="break-all text-sm font-semibold">Payment {detailId}</p>
              <div className="flex gap-2"><Button size="xs" variant="outline" onClick={() => detail.refetch()}><RefreshCw className="size-3" /> Refresh</Button><Button size="xs" variant="ghost" onClick={() => setDetailId(null)}>Close</Button></div>
            </div>
            <DataState q={detail}><pre className="max-h-80 overflow-auto rounded-lg bg-muted p-3 text-xs">{JSON.stringify(detail.data?.payment ?? {}, null, 2)}</pre></DataState>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

/* ---------- D. Customers ---------- */

function CustomersTab() {
  const [search, setSearch] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [page, setPage] = useState(0);
  const path = `/api/admin/bachs/customers?page=${page + 1}&pageSize=20${submitted ? `&search=${encodeURIComponent(submitted)}` : ""}`;
  const q = useBachsQuery<{ items: CustomerItem[]; total: number; hasMore: boolean }>(["customers", path], path);
  return (
    <Card className="border border-border/70">
      <CardHeader><CardTitle>Bachs Customers</CardTitle><CardDescription>Customer records in the merchant account. Email changes are made in the Bachs dashboard.</CardDescription></CardHeader>
      <CardContent className="space-y-3">
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); setPage(0); setSubmitted(search); }}>
          <Input placeholder="Search by email or name" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Button type="submit" variant="outline" className="sm:shrink-0"><Search className="size-3.5" /> Search</Button>
        </form>
        <DataState q={q}>
          {(q.data?.items ?? []).length === 0 ? <Empty label="No customers yet." /> : (
            <Table>
              <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Customer ID</TableHead><TableHead>Metadata</TableHead><TableHead>Created</TableHead></TableRow></TableHeader>
              <TableBody>
                {(q.data?.items ?? []).map((c) => (
                  <TableRow key={c.customer_id ?? c.id ?? c.email}>
                    <TableCell className="font-medium">{c.name ?? "—"}</TableCell>
                    <TableCell className="text-xs">{c.email ?? "—"}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{c.customer_id ?? c.id ?? "—"}</TableCell>
                    <TableCell className="max-w-[220px] truncate text-xs text-muted-foreground">{c.metadata ? JSON.stringify(c.metadata) : "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{c.created_at ? formatDateTime(c.created_at) : "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <Pager page={page} hasMore={Boolean(q.data?.hasMore)} onPage={setPage} />
        </DataState>
      </CardContent>
    </Card>
  );
}

/* ---------- E. Payouts ---------- */

function PayoutsTab() {
  const [page, setPage] = useState(0);
  const path = `/api/admin/bachs/payouts?page=${page + 1}&pageSize=20`;
  const q = useBachsQuery<{ items: PayoutItem[]; total: number; hasMore: boolean; destinations: Destination[] }>(["payouts", path], path);
  return (
    <Card className="border border-border/70">
      <CardHeader><CardTitle>Payouts</CardTitle><CardDescription>Withdrawals from your Bachs balance. <strong>Accepted is not completed</strong> — Bachs&apos; status is shown as-is.</CardDescription></CardHeader>
      <CardContent className="space-y-4">
        <DataState q={q}>
          {(q.data?.items ?? []).length === 0 ? <Empty label="No payouts yet." /> : (
            <Table>
              <TableHeader><TableRow><TableHead>Payout</TableHead><TableHead>Amount</TableHead><TableHead>Destination</TableHead><TableHead>Status</TableHead><TableHead>Failure</TableHead><TableHead>Created</TableHead><TableHead>Completed</TableHead></TableRow></TableHeader>
              <TableBody>
                {(q.data?.items ?? []).map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-xs">{p.reference ?? p.id}</TableCell>
                    <TableCell className="tabular-nums">{money(p.amount, p.currency)}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{p.destination ?? "—"}</TableCell>
                    <TableCell><StatusBadge status={p.status} /></TableCell>
                    <TableCell className="max-w-[200px] truncate text-xs text-destructive">{p.failure_reason ?? "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{p.created_at ? formatDateTime(p.created_at) : "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{p.completed_at ? formatDateTime(p.completed_at) : "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <Pager page={page} hasMore={Boolean(q.data?.hasMore)} onPage={setPage} />
        </DataState>
        <div>
          <p className="mb-2 text-sm font-semibold">Saved payout destinations</p>
          {(q.data?.destinations ?? []).length === 0 ? <Empty label="No saved destinations. Add one in the Bachs dashboard, then it appears here." /> : (
            <Table>
              <TableHeader><TableRow><TableHead>Destination</TableHead><TableHead>Type</TableHead><TableHead>Currency</TableHead><TableHead>Details</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>
                {(q.data?.destinations ?? []).map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-mono text-xs">{d.id}</TableCell>
                    <TableCell className="text-xs">{d.type}</TableCell>
                    <TableCell className="text-xs">{d.currency}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{d.bank_name ?? d.network ?? d.phone_number ?? "—"} {d.account_number ? `•${d.account_number.slice(-4)}` : d.wallet_address ? `${d.wallet_address.slice(0, 6)}…` : ""}</TableCell>
                    <TableCell><StatusBadge status={d.is_usable === false ? "unusable" : d.status} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

/* ---------- F. Subscriptions ---------- */

function SubscriptionsTab() {
  const [page, setPage] = useState(0);
  const path = `/api/admin/bachs/subscriptions?page=${page + 1}&pageSize=20`;
  const q = useBachsQuery<{ items: SubscriptionItem[]; total: number; hasMore: boolean }>(["subs", path], path);
  return (
    <Card className="border border-border/70">
      <CardHeader><CardTitle>Subscriptions</CardTitle><CardDescription>Recurring Bachs subscriptions on this account, where any exist.</CardDescription></CardHeader>
      <CardContent>
        <DataState q={q}>
          {(q.data?.items ?? []).length === 0 ? <Empty label="No subscriptions on this account." /> : (
            <Table>
              <TableHeader><TableRow><TableHead>Subscription</TableHead><TableHead>Customer</TableHead><TableHead>Amount</TableHead><TableHead>Status</TableHead><TableHead>Next billing</TableHead><TableHead>Created</TableHead></TableRow></TableHeader>
              <TableBody>
                {(q.data?.items ?? []).map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono text-xs">{s.id}</TableCell>
                    <TableCell className="text-xs">{s.customer?.name || s.customer?.email || "—"}</TableCell>
                    <TableCell className="tabular-nums">{money(s.amount, s.currency)}</TableCell>
                    <TableCell><StatusBadge status={s.status} /></TableCell>
                    <TableCell className="text-xs text-muted-foreground">{s.next_billed_at ? formatDateTime(s.next_billed_at) : "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{s.created_at ? formatDateTime(s.created_at) : "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <Pager page={page} hasMore={Boolean(q.data?.hasMore)} onPage={setPage} />
        </DataState>
      </CardContent>
    </Card>
  );
}

/* ---------- G. Webhooks ---------- */

function WebhooksTab() {
  const [page, setPage] = useState(0);
  const [endpointId, setEndpointId] = useState("");
  const qc = useQueryClient();
  const path = `/api/admin/bachs/webhooks?page=${page + 1}&pageSize=20`;
  const q = useBachsQuery<{ endpoints: WebhookEndpoint[]; events: WebhookEventItem[] }>(["webhooks", path], path);
  const resend = useMutation({
    mutationFn: (v: { endpointId: string; eventId: string }) => apiFetch("/api/admin/bachs/webhooks", { method: "POST", body: JSON.stringify(v) }),
    onSuccess: () => { toast.success("Bachs queued the redelivery."); void qc.invalidateQueries({ queryKey: ["bachs-admin", "webhooks"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  const effectiveEndpoint = endpointId || q.data?.endpoints?.[0]?.id;
  return (
    <Card className="border border-border/70">
      <CardHeader><CardTitle>Webhook Delivery History</CardTitle><CardDescription>Events as recorded by Bachs (provider side) — distinct from this app&apos;s own received-events table.</CardDescription></CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {(q.data?.endpoints ?? []).map((e) => <span key={e.id} className="inline-flex max-w-full flex-wrap items-center gap-1 break-all rounded-full bg-muted px-2 py-0.5 text-[11px]"><Webhook className="size-3 shrink-0" />{e.url ?? e.id} <StatusBadge status={e.status ?? "active"} /></span>)}
          {(q.data?.endpoints ?? []).length === 0 && page === 0 ? <span className="text-xs text-muted-foreground">No webhook endpoints configured on this Bachs account yet.</span> : null}
        </div>
        {(q.data?.endpoints ?? []).length > 1 ? (
          <div className="flex flex-col gap-2 text-xs sm:flex-row sm:items-center">
            <Label htmlFor="wh-endpoint" className="shrink-0">Replay target</Label>
            <select id="wh-endpoint" className="h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2 text-sm sm:w-auto" value={effectiveEndpoint ?? ""} onChange={(e) => setEndpointId(e.target.value)}>
              {(q.data?.endpoints ?? []).map((e) => <option key={e.id} value={e.id}>{e.url ?? e.id}</option>)}
            </select>
          </div>
        ) : null}
        <DataState q={q}>
          {(q.data?.events ?? []).length === 0 ? <Empty label="No webhook events recorded by Bachs." /> : (
            <Table>
              <TableHeader><TableRow><TableHead>Event</TableHead><TableHead>Type</TableHead><TableHead>Entity</TableHead><TableHead>Attempts</TableHead><TableHead>Last attempt</TableHead><TableHead>Error</TableHead><TableHead>Created</TableHead><TableHead className="text-right">Replay</TableHead></TableRow></TableHeader>
              <TableBody>
                {(q.data?.events ?? []).map((e) => (
                  <TableRow key={e.event_id}>
                    <TableCell className="font-mono text-[11px]">{e.event_id}</TableCell>
                    <TableCell className="text-xs">{e.event_type}</TableCell>
                    <TableCell className="font-mono text-[11px] text-muted-foreground">{e.entity_type}:{e.entity_id?.slice(0, 10) ?? "—"}</TableCell>
                    <TableCell className="text-xs">{e.attempts ?? 0} ({e.success ?? 0} ok / {e.failed ?? 0} failed)</TableCell>
                    <TableCell className="text-xs">{e.last_attempt_status ?? "pending"}{e.last_attempt_http_status ? ` · ${e.last_attempt_http_status}` : ""}</TableCell>
                    <TableCell className="max-w-[200px] truncate text-xs text-destructive">{e.last_attempt_error ?? "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{formatDateTime(e.created_at)}</TableCell>
                    <TableCell className="text-right">
                      <AlertDialog>
                        <AlertDialogTrigger render={<Button size="xs" variant="outline" disabled={!effectiveEndpoint || resend.isPending}><RotateCcw className="size-3" /> Resend</Button>} />
                        <AlertDialogContent>
                          <AlertDialogHeader><AlertDialogTitle>Resend this Bachs event?</AlertDialogTitle><AlertDialogDescription>Bachs will redeliver {e.event_type} ({e.event_id}) to endpoint {effectiveEndpoint?.slice(0, 12)}…. Your handler is idempotent, so a duplicate delivery is safe.</AlertDialogDescription></AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => effectiveEndpoint && resend.mutate({ endpointId: effectiveEndpoint, eventId: e.event_id })}>Resend event</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <Pager page={page} hasMore={(q.data?.events ?? []).length >= 20} onPage={setPage} />
        </DataState>
      </CardContent>
    </Card>
  );
}

/* ---------- H. API logs ---------- */

function LogsTab() {
  const [page, setPage] = useState(0);
  const path = `/api/admin/bachs/logs?page=${page + 1}&pageSize=25`;
  const q = useBachsQuery<{ items: LogItem[] }>(["logs", path], path);
  return (
    <Card className="border border-border/70">
      <CardHeader><CardTitle>API & Developer Logs</CardTitle><CardDescription>Bachs-provided request logs for this API key (what this server sent to Bachs). Application-side events live in the audit log.</CardDescription></CardHeader>
      <CardContent>
        <DataState q={q}>
          {(q.data?.items ?? []).length === 0 ? <Empty label="No API requests logged." /> : (
            <Table>
              <TableHeader><TableRow><TableHead>Request ID</TableHead><TableHead>Method</TableHead><TableHead>Endpoint</TableHead><TableHead>Status</TableHead><TableHead>Duration</TableHead><TableHead>Key</TableHead><TableHead>Time</TableHead></TableRow></TableHeader>
              <TableBody>
                {(q.data?.items ?? []).map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-mono text-[11px] text-muted-foreground">{l.id.slice(0, 14)}…</TableCell>
                    <TableCell className="text-xs font-semibold">{l.method}</TableCell>
                    <TableCell className="font-mono text-xs">{l.path}</TableCell>
                    <TableCell><StatusBadge status={l.status_code < 400 ? "successful" : "failed"} /> <span className="text-xs tabular-nums">{l.status_code}</span></TableCell>
                    <TableCell className="text-xs tabular-nums">{l.duration_ms ?? "—"} ms</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{l.api_key_id?.slice(0, 8)}…</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{formatDateTime(l.created_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <Pager page={page} hasMore={(q.data?.items ?? []).length >= 25} onPage={setPage} />
        </DataState>
      </CardContent>
    </Card>
  );
}

/* ---------- I. Refunds ---------- */

function RefundsTab() {
  const [page, setPage] = useState(0);
  const [chargeId, setChargeId] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const qc = useQueryClient();
  const path = `/api/admin/bachs/refunds?page=${page + 1}&pageSize=20`;
  const q = useBachsQuery<{ items: RefundItem[]; total: number }>(["refunds", path], path);
  const refundable = useBachsQuery<{ items: PaymentItem[] }>(["refundable"], "/api/admin/bachs/payments?status=succeeded&pageSize=50");
  const create = useMutation({
    mutationFn: () => apiFetch<{ refund: Record<string, unknown> }>("/api/admin/bachs/refunds", {
      method: "POST",
      body: JSON.stringify({ chargeId, ...(amount ? { amount } : {}), ...(reason ? { reason } : {}), idempotencyKey: newIdempotencyKey() }),
    }),
    onSuccess: (r) => {
      toast.success(`Refund ${String(r.refund.status ?? "submitted")} at Bachs. It is only complete after Bachs confirms it.`);
      setChargeId(""); setAmount(""); setReason("");
      void qc.invalidateQueries({ queryKey: ["bachs-admin"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <div className="flex flex-col gap-4">
      <Card className="border border-border/70">
        <CardHeader><CardTitle>Refund a Bachs Payment</CardTitle><CardDescription>Refunds are processed by Bachs and stay <strong>processing</strong> until Bachs confirms them. The customer wallet is reconciled separately after a confirmed refund.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="charge">Payment (charge) ID</Label>
              <Input id="charge" placeholder="ch_…" value={chargeId} onChange={(e) => setChargeId(e.target.value.trim())} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="refund-amount">Amount (optional, settlement currency)</Label>
              <Input id="refund-amount" placeholder="Full remaining refund if empty" value={amount} onChange={(e) => setAmount(e.target.value.trim())} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="refund-reason">Reason (optional)</Label>
              <Input id="refund-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AlertDialog>
              <AlertDialogTrigger render={<Button variant="brand" disabled={!chargeId || create.isPending}><Banknote className="size-3.5" /> Request refund</Button>} />
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Refund real money at Bachs?</AlertDialogTitle>
                  <AlertDialogDescription>This asks Bachs to refund {amount || "the full remaining amount"} on {chargeId}. Bachs reserves the balance immediately and may refuse the request. This action is audited.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => create.mutate()}>Confirm refund</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <span className="text-xs text-muted-foreground">Super Admin required · audited</span>
          </div>
        </CardContent>
      </Card>

      <Card className="border border-border/70">
        <CardHeader><CardTitle>Refundable payments</CardTitle><CardDescription>Succeeded payments Bachs marks refundable. Click one to fill its charge ID.</CardDescription></CardHeader>
        <CardContent>
          <DataState q={refundable}>
            {(refundable.data?.items ?? []).filter((p) => p.is_refundable !== false).length === 0 ? <Empty label="No refundable payments." /> : (
              <Table>
                <TableHeader><TableRow><TableHead>Charge ID</TableHead><TableHead>Customer</TableHead><TableHead>Amount</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Pick</TableHead></TableRow></TableHeader>
                <TableBody>
                  {(refundable.data?.items ?? []).map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-xs">{p.id}</TableCell>
                      <TableCell className="text-xs">{p.customer_name || p.customer_email || "—"}</TableCell>
                      <TableCell className="tabular-nums">{money(p.amount, p.currency)}</TableCell>
                      <TableCell><StatusBadge status={p.status} /></TableCell>
                      <TableCell className="text-right"><Button size="xs" variant="outline" onClick={() => setChargeId(p.id ?? "")}>Use</Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </DataState>
        </CardContent>
      </Card>

      <Card className="border border-border/70">
        <CardHeader><CardTitle>Refund history ({q.data?.total ?? 0})</CardTitle></CardHeader>
        <CardContent>
          <DataState q={q}>
            {(q.data?.items ?? []).length === 0 ? <Empty label="No refunds yet." /> : (
              <Table>
                <TableHeader><TableRow><TableHead>Refund</TableHead><TableHead>Charge</TableHead><TableHead>Reference</TableHead><TableHead>Requested</TableHead><TableHead>Refunded</TableHead><TableHead>Status</TableHead><TableHead>Created</TableHead></TableRow></TableHeader>
                <TableBody>
                  {(q.data?.items ?? []).map((r) => (
                    <TableRow key={r.refund_id}>
                      <TableCell className="font-mono text-xs">{r.refund_id}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{r.charge_id}</TableCell>
                      <TableCell className="text-xs">{r.reference ?? "—"}</TableCell>
                      <TableCell className="tabular-nums">{money(r.requested_amount, r.currency)}</TableCell>
                      <TableCell className="tabular-nums">{money(r.refunded_amount, r.currency)}</TableCell>
                      <TableCell><StatusBadge status={r.status} /></TableCell>
                      <TableCell className="text-xs text-muted-foreground">{r.created_at ? formatDateTime(r.created_at) : "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <Pager page={page} hasMore={(q.data?.items ?? []).length >= 20} onPage={setPage} />
          </DataState>
        </CardContent>
      </Card>
    </div>
  );
}

/* ---------- J. Withdrawals ---------- */

function WithdrawalsTab() {
  const qc = useQueryClient();
  const balances = useBachsQuery<BalancesResponse>(["balances"], "/api/admin/bachs/balances");
  const dests = useBachsQuery<{ items: PayoutItem[]; destinations: Destination[] }>(["payouts", "withdrawals"], "/api/admin/bachs/payouts?page=1&pageSize=10");
  const [destinationId, setDestinationId] = useState("");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [quote, setQuote] = useState<{ quote_id: string; from_currency: string; to_currency: string; from_amount: string; to_amount: string; exchange_rate: string; expires_at: string } | null>(null);
  const [fromCurrency, setFromCurrency] = useState("USD");
  const destination = useMemo(() => (dests.data?.destinations ?? []).find((d) => d.id === destinationId), [dests.data, destinationId]);
  const needsQuote = Boolean(destination && destination.currency.toUpperCase() !== fromCurrency.toUpperCase());

  const getQuote = useMutation({
    mutationFn: () => apiFetch<{ quote: typeof quote }>("/api/admin/bachs/payouts", { method: "PUT", body: JSON.stringify({ fromCurrency, toCurrency: destination?.currency, amount }) }),
    onSuccess: (r) => { setQuote(r.quote); toast.success("Quote locked. It expires quickly, so confirm the payout soon."); },
    onError: (e: Error) => toast.error(e.message),
  });
  const createPayout = useMutation({
    mutationFn: () => apiFetch<{ payout: PayoutItem }>("/api/admin/bachs/payouts", {
      method: "POST",
      body: JSON.stringify({ destinationId, ...(needsQuote ? { quoteId: quote?.quote_id } : { amount }), reference: reference || undefined, idempotencyKey: newIdempotencyKey() }),
    }),
    onSuccess: (r) => {
      toast.success(`Payout ${r.payout.status} at Bachs (${r.payout.id}). Accepted is not completed.`);
      setAmount(""); setReference(""); setQuote(null);
      void qc.invalidateQueries({ queryKey: ["bachs-admin"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const canSubmit = Boolean(destinationId && amount && (!needsQuote || quote));

  return (
    <div className="flex flex-col gap-4">
      <Card className="border border-border/70">
        <CardHeader><CardTitle>Withdraw from Bachs balance</CardTitle><CardDescription>Payouts go to a saved destination and are executed by Bachs. This moves real money; Super Admin only and audited.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="min-w-0 space-y-1.5"><Label>From balance</Label>
              <select className="h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2 text-sm" value={fromCurrency} onChange={(e) => { setFromCurrency(e.target.value); setQuote(null); }}>
                {(balances.data?.balances ?? []).map((b) => <option key={b.currency} value={b.currency}>{b.currency} ({money(b.available_balance, b.currency)})</option>)}
              </select>
            </div>
            <div className="min-w-0 space-y-1.5"><Label>Destination</Label>
              <select className="h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2 text-sm" value={destinationId} onChange={(e) => { setDestinationId(e.target.value); setQuote(null); }}>
                <option value="">Select…</option>
                {(dests.data?.destinations ?? []).map((d) => <option key={d.id} value={d.id}>{d.name} · {d.currency} · {d.is_usable === false ? "unusable" : d.status}</option>)}
              </select>
            </div>
            <div className="min-w-0 space-y-1.5"><Label>Amount</Label><Input inputMode="decimal" placeholder="100.00" value={amount} onChange={(e) => { setAmount(e.target.value.trim()); setQuote(null); }} /></div>
            <div className="min-w-0 space-y-1.5"><Label>Reference (optional)</Label><Input value={reference} onChange={(e) => setReference(e.target.value)} /></div>
          </div>
          {needsQuote ? (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted/60 p-3 text-xs">
              <ArrowDownToLine className="size-4" /> Destination is {destination?.currency}; a quote is required to convert from {fromCurrency}.
              <Button size="xs" variant="outline" disabled={!amount || getQuote.isPending} onClick={() => getQuote.mutate()}>Get quote</Button>
              {quote ? <span className="font-semibold">{quote.from_amount} {quote.from_currency} → {quote.to_amount} {quote.to_currency} @ {quote.exchange_rate}</span> : null}
            </div>
          ) : null}
          <AlertDialog>
            <AlertDialogTrigger render={<Button variant="brand" disabled={!canSubmit || createPayout.isPending}><Landmark className="size-3.5" /> Create payout</Button>} />
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Send a real payout?</AlertDialogTitle>
                <AlertDialogDescription>{amount} {fromCurrency} to {destination?.name} ({destination?.currency}){needsQuote && quote ? ` using quote ${quote.quote_id}` : ""}. Bachs debits your balance plus its fee and may hold the payout for review.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => createPayout.mutate()}>Confirm payout</AlertDialogAction></AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          {(dests.data?.destinations ?? []).length === 0 ? <p className="text-xs text-muted-foreground">No saved destination yet. Add one in the Bachs dashboard first.</p> : null}
        </CardContent>
      </Card>

      <Card className="border border-border/70">
        <CardHeader><CardTitle>Available to withdraw</CardTitle></CardHeader>
        <CardContent>
          <DataState q={balances}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(balances.data?.balances ?? []).map((b) => <Kpi key={b.currency} label={b.currency} value={money(b.available_balance, b.currency)} hint={`Pending: ${money(b.pending_balance, b.currency)}`} icon={CreditCard} />)}
            </div>
          </DataState>
        </CardContent>
      </Card>

      <Card className="border border-border/70">
        <CardHeader><CardTitle>Recent withdrawals</CardTitle></CardHeader>
        <CardContent>
          <DataState q={dests}>
            {(dests.data?.items ?? []).length === 0 ? <Empty label="No withdrawals yet." /> : (
              <Table>
                <TableHeader><TableRow><TableHead>Reference</TableHead><TableHead>Amount</TableHead><TableHead>Destination</TableHead><TableHead>Status</TableHead><TableHead>Created</TableHead></TableRow></TableHeader>
                <TableBody>
                  {(dests.data?.items ?? []).map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-xs">{p.reference ?? p.id}</TableCell>
                      <TableCell className="tabular-nums">{money(p.amount, p.currency)}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{p.destination ?? "—"}</TableCell>
                      <TableCell><StatusBadge status={p.status} /></TableCell>
                      <TableCell className="text-xs text-muted-foreground">{p.created_at ? formatDateTime(p.created_at) : "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </DataState>
        </CardContent>
      </Card>

      <Card size="sm" className="border border-border/70">
        <CardContent className="flex items-start gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" />
          <p>Payouts and refunds never bypass Bachs: this app only sends documented API requests with your server-side key. Bachs&apos; own review, 2FA and approval rules still apply, and the <Building2 className="inline size-3.5" /> Bachs dashboard remains the place for account-level changes.</p>
        </CardContent>
      </Card>
    </div>
  );
}
