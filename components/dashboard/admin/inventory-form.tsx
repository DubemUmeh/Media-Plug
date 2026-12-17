"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { PLATFORM_LABELS } from "@/lib/marketplace/format";
import type {
  InventoryAccount,
  InventoryStatus,
  PlatformId,
} from "@/lib/marketplace/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function InventoryForm({ existing }: { existing?: InventoryAccount }) {
  const router = useRouter();
  const { products, addInventoryAccount, updateInventoryAccount } = useMarketplace();

  const [productId, setProductId] = useState(existing?.productId ?? products[0]?.id ?? "");
  const [platform, setPlatform] = useState<PlatformId>(existing?.platform ?? "instagram");
  const [handle, setHandle] = useState(existing?.handle ?? "");
  const [followersCount, setFollowersCount] = useState(String(existing?.followersCount ?? 25000));
  const [accountAgeYear, setAccountAgeYear] = useState(String(existing?.accountAgeYear ?? 2020));
  const [country, setCountry] = useState(existing?.country ?? "United States");
  const [ogeIncluded, setOgeIncluded] = useState(existing?.ogeIncluded ?? true);
  const [status, setStatus] = useState<InventoryStatus>(existing?.status ?? "available");
  const [specsSummary, setSpecsSummary] = useState(
    existing?.specsSummary ?? "25K followers · 4.2% ER · OGE Verified"
  );

  const [loginEmail, setLoginEmail] = useState(existing?.credentials.loginEmail ?? "");
  const [password, setPassword] = useState(existing?.credentials.password ?? "");
  const [originalEmail, setOriginalEmail] = useState(
    existing?.credentials.originalEmail ?? ""
  );
  const [originalEmailPassword, setOriginalEmailPassword] = useState(
    existing?.credentials.originalEmailPassword ?? ""
  );
  const [recoveryNotes, setRecoveryNotes] = useState(
    existing?.credentials.recoveryNotes ?? "Enable hardware 2FA after ownership verification."
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const linkedProduct = products.find((p) => p.id === productId);
    const payload = {
      productId,
      productTitle: linkedProduct?.title ?? "Unassigned Product",
      platform,
      handle: handle.trim(),
      followersCount: Number(followersCount) || 0,
      accountAgeYear: Number(accountAgeYear) || 2020,
      country: country.trim(),
      ogeIncluded,
      status,
      specsSummary: specsSummary.trim(),
      credentials: {
        username: handle.replace(/^@/, "").trim(),
        loginEmail: loginEmail.trim(),
        password: password.trim(),
        originalEmail: originalEmail.trim(),
        originalEmailPassword: originalEmailPassword.trim(),
        twoFactorBackupCodes: existing?.credentials.twoFactorBackupCodes ?? [
          "1042-8819",
          "5520-3314",
          "7741-9021",
          "8832-1190",
        ],
        recoveryNotes: recoveryNotes.trim(),
      },
    };

    const tid = toast.loading(existing ? "Saving inventory account..." : "Adding inventory account...");
    try {
      if (existing) {
        updateInventoryAccount(existing.id, payload);
        toast.success("Inventory account updated", { id: tid });
        router.push(`/admin/inventory/${existing.id}`);
      } else {
        const created = addInventoryAccount(payload);
        toast.success("Inventory account added", { id: tid });
        router.push(`/admin/inventory/${created.id}`);
      }
    } catch {
      toast.error("Could not save this inventory account. Please try again.", { id: tid });
    }
  };

  return (
    <Card className="border border-border/70">
      <CardHeader>
        <CardTitle>{existing ? "Edit Inventory Account" : "Add Account to Vault"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5 md:col-span-2">
              <Label>Associated Product Listing</Label>
              <Select value={productId} onValueChange={(v) => setProductId(v ?? productId)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Platform</Label>
              <Select
                value={platform}
                onValueChange={(v) => setPlatform((v as PlatformId) ?? "instagram")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(PLATFORM_LABELS) as PlatformId[]).map((pid) => (
                    <SelectItem key={pid} value={pid}>
                      {PLATFORM_LABELS[pid]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inv-handle">Account Handle</Label>
              <Input
                id="inv-handle"
                placeholder="@handle"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inv-followers">Follower Count</Label>
              <Input
                id="inv-followers"
                type="number"
                value={followersCount}
                onChange={(e) => setFollowersCount(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inv-year">Account Vintage Year</Label>
              <Input
                id="inv-year"
                type="number"
                value={accountAgeYear}
                onChange={(e) => setAccountAgeYear(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inv-country">Region</Label>
              <Input
                id="inv-country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Inventory Status</Label>
              <Select
                value={status}
                onValueChange={(v) => setStatus((v as InventoryStatus) ?? "available")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="reserved">Reserved</SelectItem>
                  <SelectItem value="sold">Sold</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="inv-specs">Specifications Summary</Label>
              <Input
                id="inv-specs"
                value={specsSummary}
                onChange={(e) => setSpecsSummary(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-border/70 p-3">
            <Switch checked={ogeIncluded} onCheckedChange={(c) => setOgeIncluded(Boolean(c))} />
            <span className="text-xs font-medium">Original Email (OGE) Included in Vault</span>
          </div>

          <div className="space-y-4 border border-border/70 bg-sand/60 p-4">
            <p className="text-xs font-semibold tracking-widest uppercase">
              Protected Vault Credentials
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cred-email">Login Email</Label>
                <Input
                  id="cred-email"
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cred-pw">Account Password</Label>
                <Input
                  id="cred-pw"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cred-oge">Original Email (OGE)</Label>
                <Input
                  id="cred-oge"
                  type="email"
                  value={originalEmail}
                  onChange={(e) => setOriginalEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cred-oge-pw">OGE Password</Label>
                <Input
                  id="cred-oge-pw"
                  type="password"
                  value={originalEmailPassword}
                  onChange={(e) => setOriginalEmailPassword(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cred-notes">Recovery & Transfer Notes</Label>
              <Textarea
                id="cred-notes"
                rows={2}
                value={recoveryNotes}
                onChange={(e) => setRecoveryNotes(e.target.value)}
              />
            </div>
          </div>

          <Button type="submit">
            <Save className="size-3.5" />
            {existing ? "Save Account Changes" : "Add Inventory Account"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
