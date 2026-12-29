"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2 } from "lucide-react";
import { setNewPassword } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return <main className="flex min-h-screen items-center justify-center bg-brand-bg p-4">
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-cyan/20 bg-brand-cyan/5"><KeyRound className="h-7 w-7 text-brand-cyan" /></div>
        <CardTitle>Set a new password</CardTitle>
        <CardDescription>Choose a private password that only you know.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={(formData) => startTransition(async () => {
          setError(null);
          const result = await setNewPassword(formData);
          if (result?.error) setError(result.error);
          else router.replace("/login?password_reset=success");
        })} className="space-y-4">
          {error && <p role="alert" className="rounded-lg border border-brand-error/30 bg-brand-error/10 p-3 text-sm text-brand-error">{error}</p>}
          <div className="space-y-2"><Label htmlFor="password">New password</Label><Input id="password" name="password" type="password" minLength={12} required autoComplete="new-password" /></div>
          <div className="space-y-2"><Label htmlFor="confirm_password">Confirm new password</Label><Input id="confirm_password" name="confirm_password" type="password" minLength={12} required autoComplete="new-password" /></div>
          <p className="text-xs text-brand-muted">Use at least 12 characters. Changing it signs out existing sessions.</p>
          <Button className="w-full" disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{pending ? "Updating password…" : "Update password"}</Button>
        </form>
        <p className="mt-4 text-center text-sm text-brand-muted"><Link href="/login" className="text-brand-cyan hover:underline">Return to sign in</Link></p>
      </CardContent>
    </Card>
  </main>;
}
