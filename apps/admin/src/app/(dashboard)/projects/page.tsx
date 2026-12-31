import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth";
import { Plus, FolderKanban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

export default async function ProjectsPage() {
  const session = await requirePermission("projects.view");
  const supabase = await createServerSupabaseClient();

  const { data: projects, error } = await supabase
    .from("projects")
    .select("id, title, slug, status, featured, technologies")
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Could not load projects: ${error.message}`);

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

      {!projects || projects.length === 0 ? (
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
              {projects.map((project) => (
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
        </Card>
      )}
    </div>
  );
}
