"use client";
import { useState } from "react";
import { ShieldCheck, ShieldAlert } from "lucide-react";
import { useMarketplace } from "@/lib/marketplace/store";
import { useVerificationQuery } from "@/hooks/queries";
import { useSubmitVerificationMutation } from "@/hooks/mutations";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { authClient } from "@/lib/auth/auth-client";

/** Identity (KYC) verification — distinct from Better Auth email verification. Required server-side for purchases/funding. */
export function VerificationCard() {
  const { verificationStatus } = useMarketplace();
  const { data: session } = authClient.useSession();
  const vq = useVerificationQuery(Boolean(session?.user));
  const status = ((vq.data as { status?: string } | undefined)?.status ?? verificationStatus) as string;
  const mut = useSubmitVerificationMutation();
  const [form, setForm] = useState({ fullName: "", dateOfBirth: "", country: "", documentType: "passport", documentReference: "" });
  const [fileName, setFileName] = useState("");
  const [mime, setMime] = useState<"image/jpeg" | "image/png" | "application/pdf">("image/jpeg");
  const [size, setSize] = useState(1);

  if (!session?.user) return null;
  if (status === "verified") return (
    <Card className="border-[#4CAF50]/40"><CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck className="size-4 text-[#128C7E]" /> Identity Verified</CardTitle><CardDescription>Marketplace purchases and wallet funding are unlocked.</CardDescription></CardHeader></Card>
  );
  return (
    <Card className="border-border/70">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><ShieldAlert className="size-4 text-[#B45309]" /> Identity Verification {status === "pending" ? "(Pending review)" : status === "rejected" ? "(Rejected — resubmit)" : "(Required)"}</CardTitle>
        <CardDescription>Unverified users can browse, but the server blocks purchases and wallet funding until verification is approved. Documents are stored privately and never published.</CardDescription>
      </CardHeader>
      <CardContent>
        {status === "pending" ? <p className="text-sm text-muted-foreground">Your submission is under review. We&apos;ll notify you of the decision.</p> : (
          <form className="max-w-xl space-y-4" onSubmit={(e) => { e.preventDefault(); mut.mutate({ ...form, documentMimeType: mime, documentSizeBytes: size }); }}>
            {mut.isError ? <Alert variant="destructive"><AlertDescription>{(mut.error as Error).message}</AlertDescription></Alert> : null}
            {mut.isSuccess ? <Alert><AlertDescription>Submitted for review.</AlertDescription></Alert> : null}
            <div className="space-y-1.5"><Label>Full legal name</Label><Input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5"><Label>Date of birth</Label><Input required type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Country</Label><Input required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></div>
            </div>
            <div className="space-y-1.5"><Label>Document type</Label>
              <select className="h-9 w-full rounded-md border bg-transparent px-3 text-sm" value={form.documentType} onChange={(e) => setForm({ ...form, documentType: e.target.value })}>
                <option value="passport">Passport</option><option value="drivers_license">Driver&apos;s license</option><option value="national_id">National ID</option>
              </select></div>
            <div className="space-y-1.5"><Label>Document file (JPEG/PNG/PDF, max 10 MB)</Label>
              <Input type="file" accept=".jpg,.jpeg,.png,.pdf" required onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFileName(f.name); setSize(f.size); setMime((f.type === "application/pdf" ? "application/pdf" : f.type === "image/png" ? "image/png" : "image/jpeg") as typeof mime); setForm({ ...form, documentReference: `verification/${session.user.id}/${Date.now()}-${f.name.replace(/[^a-zA-Z0-9._-]/g, "_")}` }); } }} />
              {fileName ? <p className="text-xs text-muted-foreground">Selected: {fileName} — private storage key recorded (file upload endpoint must be wired to your object store in production; see BACKEND.md).</p> : null}</div>
            <Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Submitting…" : "Submit for verification"}</Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
