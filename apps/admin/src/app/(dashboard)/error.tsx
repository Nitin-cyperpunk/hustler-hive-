"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Admin section failed to load", { message: error.message, digest: error.digest });
  }, [error]);

  return (
    <Card role="alert" className="mx-auto max-w-2xl border-brand-error/30">
      <CardContent className="flex flex-col items-start gap-4 py-8">
        <div className="flex items-center gap-2 text-brand-error"><AlertTriangle className="h-5 w-5" /><h2 className="font-semibold">This section could not be loaded</h2></div>
        <p className="text-sm text-brand-muted">Refresh the section to retry. If it keeps failing, share this message with your project administrator: {error.message}</p>
        <Button onClick={() => reset()}><RefreshCw className="h-4 w-4" />Retry</Button>
      </CardContent>
    </Card>
  );
}
