"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Hexagon, LogIn, Loader2, AlertCircle } from "lucide-react";
import { createClient } from "@hustlers-hive/shared/supabase/client";
import { getInviteActivationState, login, requestPasswordReset } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);

  useEffect(() => {
    if (!window.location.hash.includes("access_token=")) return;
    let cancelled = false;
    async function finishInvite() {
      const fragment = new URLSearchParams(window.location.hash.slice(1));
      const accessToken = fragment.get("access_token");
      const refreshToken = fragment.get("refresh_token");
      const recoveryType = fragment.get("type") === "recovery";
      const authError = fragment.get("error_description") || fragment.get("error");
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      if (authError) {
        if (!cancelled) setError("This invitation link is invalid or expired. Ask an administrator to resend it.");
        return;
      }
      const supabase = createClient();
      let session = (await supabase.auth.getSession()).data.session;
      if (!session && accessToken && refreshToken) {
        const { data, error: sessionError } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
        if (sessionError) {
          if (!cancelled) setError("This invitation link is invalid or expired. Ask an administrator to resend it.");
          return;
        }
        session = data.session;
      }
      if (!session) {
        if (!cancelled) setError("This invitation link is invalid or expired. Ask an administrator to resend it.");
        return;
      }
      if (recoveryType) {
        router.replace("/reset-password");
        return;
      }
      const result = await getInviteActivationState();
      if (result.invited) router.replace("/onboarding");
      else if (!cancelled) setError(result.error ?? "This account is not waiting for invitation activation.");
    }
    void finishInvite();
    return () => { cancelled = true; };
  }, [router]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const result = await login(formData);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-bg p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-cyan/20 bg-brand-cyan/5">
            <Hexagon className="h-7 w-7 text-brand-cyan" />
          </div>
          <CardTitle className="text-xl">Hustlers Hive Admin</CardTitle>
          <CardDescription>Sign in to manage community content</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {new URLSearchParams(typeof window === "undefined" ? "" : window.location.search).get("password_reset") === "success" && (
              <div className="rounded-lg border border-brand-success/30 bg-brand-success/10 px-3 py-2.5 text-sm text-brand-success">Password changed. Sign in with your new password.</div>
            )}
            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-brand-error/20 bg-brand-error/5 px-3 py-2.5 text-sm text-brand-error">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                autoFocus
                placeholder="you@example.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <button type="button" onClick={() => { setResetOpen((open) => !open); setResetError(null); setResetMessage(null); }} className="mt-4 w-full text-center text-sm text-brand-cyan hover:underline">
            {resetOpen ? "Back to sign in" : "Forgot or change your password?"}
          </button>
          {resetOpen && <form action={async (formData) => {
            setResetError(null); setResetMessage(null);
            const result = await requestPasswordReset(formData);
            if (result.error) setResetError(result.error);
            else setResetMessage("If an account exists for that email, a secure reset link is on its way. Check your inbox.");
          }} className="mt-4 space-y-3 rounded-lg border border-brand-border p-4">
            <Label htmlFor="reset-email">Account email</Label>
            <Input id="reset-email" name="email" type="email" required defaultValue="" autoComplete="email" placeholder="you@example.com" />
            {resetError && <p className="text-sm text-brand-error">{resetError}</p>}
            {resetMessage && <p className="text-sm text-brand-success">{resetMessage}</p>}
            <Button type="submit" variant="secondary" className="w-full">Send password reset link</Button>
          </form>}

          <p className="mt-6 text-center text-xs text-brand-muted">
            Only authorized organizers can access this dashboard.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
