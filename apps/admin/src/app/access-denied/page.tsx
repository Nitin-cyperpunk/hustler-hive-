import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldX } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AccessDeniedPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-bg p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <ShieldX className="mx-auto mb-2 h-10 w-10 text-brand-warning" />
          <CardTitle>Access not available</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-brand-muted">Your account is signed in, but its role does not have permission to open this page. Ask a Super Admin if you believe you need access.</p>
          <Button asChild><Link href="/">Return to dashboard</Link></Button>
        </CardContent>
      </Card>
    </main>
  );
}
