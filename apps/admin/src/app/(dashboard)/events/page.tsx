import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth";
import { Plus, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { TablePagination } from "@/components/table-pagination";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

export default async function EventsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await requirePermission("events.view");
  const supabase = await createServerSupabaseClient();
  const params = await searchParams;
  const requestedPage = Number(Array.isArray(params.page) ? params.page[0] : params.page) || 1;
  const requestedSize = Number(Array.isArray(params.pageSize) ? params.pageSize[0] : params.pageSize) || 25;
  const pageSize = [10, 25, 50, 100].includes(requestedSize) ? requestedSize : 25;
  const page = Math.max(1, requestedPage);

  const { data: events, error, count } = await supabase
    .from("events")
    .select("id, title, slug, starts_at, location_name, status, featured", { count: "exact" })
    .order("starts_at", { ascending: false }).order("id", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);
  if (error) throw new Error(`Could not load events: ${error.message}`);
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  let normalizedEvents = events;
  if (safePage !== page) {
    const corrected = await supabase.from("events").select("id, title, slug, starts_at, location_name, status, featured")
      .order("starts_at", { ascending: false }).order("id", { ascending: false })
      .range((safePage - 1) * pageSize, safePage * pageSize - 1);
    if (corrected.error) throw new Error(`Could not load events: ${corrected.error.message}`);
    normalizedEvents = corrected.data;
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-brand-text">Events</h1>
          <p className="text-sm text-brand-muted">Manage community events, meetups, and workshops</p>
        </div>
        {session.permissions.includes("events.create") && <Button asChild>
          <Link href="/events/new">
            <Plus className="h-4 w-4" />
            New Event
          </Link>
        </Button>}
      </div>

      {!normalizedEvents || normalizedEvents.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Calendar className="mx-auto h-8 w-8 text-brand-muted" />
            <p className="mt-3 text-sm text-brand-muted">No events yet.</p>
            {session.permissions.includes("events.create") && <Button variant="link" asChild className="mt-2">
              <Link href="/events/new">
                <Plus className="h-3.5 w-3.5" />
                Create your first event
              </Link>
            </Button>}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead className="hidden md:table-cell">Date</TableHead>
                <TableHead className="hidden lg:table-cell">Location</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {normalizedEvents.map((event) => (
                <TableRow key={event.id}>
                  <TableCell>
                    <div className="font-medium text-brand-text">{event.title}</div>
                    {event.featured && (
                      <Badge variant="warning" className="mt-1">Featured</Badge>
                    )}
                  </TableCell>
                  <TableCell className="hidden text-brand-muted md:table-cell">
                    {new Date(event.starts_at).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </TableCell>
                  <TableCell className="hidden text-brand-muted lg:table-cell">
                    {event.location_name ?? "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={event.status === "published" ? "published" : event.status === "completed" ? "success" : "draft"}>
                      {event.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {session.permissions.includes("events.update") && <Button variant="ghost" size="sm" asChild>
                      <Link href={`/events/${event.id}/edit`}>Edit</Link>
                    </Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination basePath="/events" page={safePage} pageSize={pageSize} total={total} />
        </Card>
      )}
    </div>
  );
}
