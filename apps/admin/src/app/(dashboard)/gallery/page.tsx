import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth";
import { Images } from "lucide-react";
import { GalleryManager } from "@/components/gallery-manager";
import { Card, CardContent } from "@/components/ui/card";

export default async function GalleryPage() {
  const session = await requirePermission("gallery.view");
  const supabase = await createServerSupabaseClient();

  const { data: images, error: imagesError } = await supabase
    .from("gallery_images")
    .select("*")
    .order("sort_order", { ascending: true });

  const { data: events, error: eventsError } = await supabase
    .from("events")
    .select("id, title")
    .order("starts_at", { ascending: false });

  if (imagesError) throw new Error(`Could not load gallery images: ${imagesError.message}`);
  if (eventsError) throw new Error(`Could not load gallery events: ${eventsError.message}`);
  const creatorIds = [...new Set((images ?? []).map((image) => image.created_by).filter((id): id is string => !!id))];
  const { data: creators, error: creatorsError } = await supabase.from("profiles")
    .select("user_id, full_name").in("user_id", creatorIds.length > 0 ? creatorIds : ["__none__"]);
  if (creatorsError) throw new Error(`Could not load gallery uploader names: ${creatorsError.message}`);
  const creatorNames = new Map((creators ?? []).map((creator) => [creator.user_id, creator.full_name]));
  const imageRows = (images ?? []).map((image) => ({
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
      />
    </div>
  );
}
