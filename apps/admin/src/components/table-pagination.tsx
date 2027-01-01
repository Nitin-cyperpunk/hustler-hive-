"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export function TablePagination({
  basePath,
  page,
  pageSize,
  total,
  query = "",
}: {
  basePath: string;
  page: number;
  pageSize: number;
  total: number;
  query?: string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const href = (nextPage: number, size = pageSize) => {
    const params = new URLSearchParams(query);
    params.set("page", String(nextPage));
    params.set("pageSize", String(size));
    return `${basePath}?${params.toString()}`;
  };

  return (
    <nav aria-label="Table pagination" className="flex flex-col gap-3 border-t border-brand-border px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-brand-muted" aria-live="polite">
        {total === 0 ? "No records" : `Showing ${from}–${to} of ${total}`}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-xs text-brand-muted">
          Rows
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(event) => { window.location.href = href(1, Number(event.target.value)); }}
            className="h-8 rounded-md border border-brand-border bg-brand-bg px-2 text-brand-text"
          >
            {[10, 25, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}
          </select>
        </label>
        <span className="min-w-20 text-center text-xs text-brand-muted">Page {page} of {pages}</span>
        {page <= 1 ? <Button variant="outline" size="sm" disabled>First</Button> : <Button asChild variant="outline" size="sm"><Link href={href(1)}>First</Link></Button>}
        {page <= 1 ? <Button variant="outline" size="sm" disabled>Previous</Button> : <Button asChild variant="outline" size="sm"><Link href={href(page - 1)}>Previous</Link></Button>}
        {page >= pages ? <Button variant="outline" size="sm" disabled>Next</Button> : <Button asChild variant="outline" size="sm"><Link href={href(page + 1)}>Next</Link></Button>}
        {page >= pages ? <Button variant="outline" size="sm" disabled>Last</Button> : <Button asChild variant="outline" size="sm"><Link href={href(pages)}>Last</Link></Button>}
      </div>
    </nav>
  );
}
