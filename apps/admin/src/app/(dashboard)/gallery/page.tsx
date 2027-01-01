import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth";
import { Images } from "lucide-react";
import { GalleryManager } from "@/components/gallery-manager";
import { Card, CardContent } from "@/components/ui/card";

export default async function GalleryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await requirePermission("gallery.view");
  const supabase = await createServerSupabaseClient();
  const params = await searchParams;
  const requestedPage = Number(Array.isArray(params.page) ? params.page[0] : params.page) || 1;
  const requestedSize = Number(Array.isArray(params.pageSize) ? params.pageSize[0] : params.pageSize) || 25;
  const pageSize = [10, 25, 50, 100].includes(requestedSize) ? requestedSize : 25;
  const page = Math.max(1, requestedPage);

  const { data: images, error: imagesError, count } = await supabase
    .from("gallery_images")
    .select("*", { count: "exact" })
    .order("sort_order", { ascending: true }).order("id", { ascending: true })
    .range((page - 1) * pageSize, page * pageSize - 1);

  const { data: events, error: eventsError } = await supabase
    .from("events")
    .select("id, title")
    .order("starts_at", { ascending: false });

  if (imagesError) throw new Error(`Could not load gallery images: ${imagesError.message}`);
  const total = count ?? 0;
  const safePage = Math.min(page, Math.max(1, Math.ceil(total / pageSize)));
  const visibleImages = safePage === page ? images : (await supabase.from("gallery_images")
    .select("*").order("sort_order", { ascending: true }).order("id", { ascending: true })
    .range((safePage - 1) * pageSize, safePage * pageSize - 1)).data;
  if (eventsError) throw new Error(`Could not load gallery events: ${eventsError.message}`);
  const creatorIds = [...new Set((visibleImages ?? []).map((image) => image.created_by).filter((id): id is string => !!id))];
  const { data: creators, error: creatorsError } = await supabase.from("profiles")
    .select("user_id, full_name").in("user_id", creatorIds.length > 0 ? creatorIds : ["__none__"]);
  if (creatorsError) throw new Error(`Could not load gallery uploader names: ${creatorsError.message}`);
  const creatorNames = new Map((creators ?? []).map((creator) => [creator.user_id, creator.full_name]));
  const imageRows = (visibleImages ?? []).map((image) => ({
    ...image,
    uploader_name: creatorNames.get(image.created_by) ?? "Former team member",
    image_url: supabase.storage.from("community-media").getPublicUrl(image.storage_path).data.publicUrl,
  }));

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-lg font-bold text-brand-text">Gallery</h1>
        <p className="text-sm text-brand-muted">Manage community photos</p>
      </div>

      {imageRows.length === 0 ? (
        <Card className="mb-6">
          <CardContent className="py-12 text-center">
            <Images className="mx-auto h-8 w-8 text-brand-muted" />
            <p className="mt-3 text-sm text-brand-muted">No gallery images yet.</p>
            <p className="text-xs text-brand-muted/70">Upload images using the form below.</p>
          </CardContent>
        </Card>
      ) : null}

      <GalleryManager
        initialImages={imageRows}
        events={events ?? []}
        canSubmit={session.permissions.includes("gallery.submit")}
        canEdit={session.permissions.includes("gallery.publish")}
        canDelete={session.permissions.includes("gallery.delete")}
        pagination={{ page: safePage, pageSize, total }}
      />
    </div>
  );
}
