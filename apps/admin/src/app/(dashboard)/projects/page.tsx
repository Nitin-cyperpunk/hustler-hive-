import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth";
import { Plus, FolderKanban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { TablePagination } from "@/components/table-pagination";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await requirePermission("projects.view");
  const supabase = await createServerSupabaseClient();
  const params = await searchParams;
  const requestedPage = Number(Array.isArray(params.page) ? params.page[0] : params.page) || 1;
  const requestedSize = Number(Array.isArray(params.pageSize) ? params.pageSize[0] : params.pageSize) || 25;
  const pageSize = [10, 25, 50, 100].includes(requestedSize) ? requestedSize : 25;
  const page = Math.max(1, requestedPage);

  const { data: projects, error, count } = await supabase
    .from("projects")
    .select("id, title, slug, status, featured, technologies", { count: "exact" })
    .order("created_at", { ascending: false }).order("id", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);
  if (error) throw new Error(`Could not load projects: ${error.message}`);
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  let visibleProjects = projects;
  if (safePage !== page) {
    const corrected = await supabase.from("projects").select("id, title, slug, status, featured, technologies")
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .range((safePage - 1) * pageSize, safePage * pageSize - 1);
    if (corrected.error) throw new Error(`Could not load projects: ${corrected.error.message}`);
    visibleProjects = corrected.data;
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-brand-text">Projects</h1>
          <p className="text-sm text-brand-muted">Manage community and open-source projects</p>
        </div>
        {session.permissions.includes("projects.create") && <Button asChild>
          <Link href="/projects/new">
            <Plus className="h-4 w-4" />
            New Project
          </Link>
        </Button>}
      </div>

      {!visibleProjects || visibleProjects.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FolderKanban className="mx-auto h-8 w-8 text-brand-muted" />
            <p className="mt-3 text-sm text-brand-muted">No projects yet.</p>
            {session.permissions.includes("projects.create") && <Button variant="link" asChild className="mt-2">
              <Link href="/projects/new">
                <Plus className="h-3.5 w-3.5" />
                Create your first project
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
                <TableHead className="hidden md:table-cell">Technologies</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleProjects.map((project) => (
                <TableRow key={project.id}>
                  <TableCell>
                    <div className="font-medium text-brand-text">{project.title}</div>
                    {project.featured && (
                      <Badge variant="warning" className="mt-1">Featured</Badge>
                    )}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <div className="flex flex-wrap gap-1">
                      {(project.technologies ?? []).slice(0, 3).map((tech: string) => (
                        <Badge key={tech} variant="secondary" className="text-xs">
                          {tech}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={project.status === "published" ? "published" : "draft"}>
                      {project.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {session.permissions.includes("projects.update") && <Button variant="ghost" size="sm" asChild>
                      <Link href={`/projects/${project.id}/edit`}>Edit</Link>
                    </Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination basePath="/projects" page={safePage} pageSize={pageSize} total={total} />
        </Card>
      )}
    </div>
  );
}
