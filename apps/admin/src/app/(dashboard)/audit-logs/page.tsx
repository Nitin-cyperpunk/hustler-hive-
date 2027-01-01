import { requirePermission } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ScrollText } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { EmptyState } from "@/components/empty-state";
import { TablePagination } from "@/components/table-pagination";

function actionVariant(action: string): "default" | "success" | "destructive" | "warning" | "outline" {
  if (action.includes("created") || action.includes("published")) return "success";
  if (action.includes("deleted") || action.includes("deactivated") || action.includes("revoked")) return "destructive";
  if (action.includes("updated") || action.includes("changed")) return "warning";
  return "outline";
}

function formatMetadata(metadata: unknown): string | null {
  if (!metadata || typeof metadata !== "object") return null;
  const entries = Object.entries(metadata as Record<string, unknown>);
  if (entries.length === 0) return null;
  return entries
    .map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`)
    .join(", ");
}

export default async function AuditLogsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requirePermission("audit_logs.view");
  const supabase = await createServerSupabaseClient();
  const params = await searchParams;
  const requestedPage = Number(Array.isArray(params.page) ? params.page[0] : params.page) || 1;
  const requestedSize = Number(Array.isArray(params.pageSize) ? params.pageSize[0] : params.pageSize) || 25;
  const pageSize = [10, 25, 50, 100].includes(requestedSize) ? requestedSize : 25;
  const page = Math.max(1, requestedPage);

  const { data: logs, error, count } = await supabase
    .from("audit_logs")
    .select("id, actor_id, action, target_type, target_id, metadata, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);
  if (error) throw new Error(`Could not load audit logs: ${error.message}`);
  const total = count ?? 0;
  const safePage = Math.min(page, Math.max(1, Math.ceil(total / pageSize)));
  const visibleLogs = safePage === page ? logs : (await supabase.from("audit_logs")
    .select("id, actor_id, action, target_type, target_id, metadata, created_at")
    .order("created_at", { ascending: false }).order("id", { ascending: false })
    .range((safePage - 1) * pageSize, safePage * pageSize - 1)).data;

  const actorIds = [...new Set((visibleLogs ?? []).map((l) => l.actor_id))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("user_id, full_name")
    .in("user_id", actorIds.length > 0 ? actorIds : ["__none__"]);

  const nameMap = new Map(
    (profiles ?? []).map((p) => [p.user_id, p.full_name]),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-bold text-brand-text">Audit Logs</h1>
        <p className="text-sm text-brand-muted">
          Security-sensitive actions performed by team members.
        </p>
      </div>

      {!visibleLogs || visibleLogs.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No audit logs yet"
          description="Actions performed by team members will appear here."
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleLogs.map((log) => {
                const details = formatMetadata(log.metadata);
                return (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap text-sm text-brand-muted">
                      {new Date(log.created_at).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </TableCell>
                    <TableCell className="text-sm font-medium">
                      {nameMap.get(log.actor_id) ?? log.actor_id.slice(0, 8)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={actionVariant(log.action)}>
                        {log.action.replace(/\./g, " ")}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-brand-muted">
                      {log.target_type && (
                        <span>
                          {log.target_type}
                          {log.target_id ? `: ${log.target_id.slice(0, 8)}` : ""}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[240px] text-xs text-brand-muted">
                      {details ? (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="block truncate cursor-help">
                                {details}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side="left" className="max-w-sm">
                              <pre className="whitespace-pre-wrap text-xs">
                                {JSON.stringify(log.metadata, null, 2)}
                              </pre>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <TablePagination basePath="/audit-logs" page={safePage} pageSize={pageSize} total={total} />
        </Card>
      )}
    </div>
  );
}
