"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload, Trash2, Loader2, ImageOff, Eye, ExternalLink, ChevronLeft, ChevronRight, Save } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@hustlers-hive/shared/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { TablePagination } from "@/components/table-pagination";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  uploadGalleryImage,
  deleteGalleryImage,
  updateGalleryImage,
} from "@/app/(dashboard)/gallery/actions";

interface GalleryImage {
  id: string;
  storage_path: string;
  alt_text: string | null;
  caption: string | null;
  event_id: string | null;
  category: string;
  status: string;
  sort_order: number;
  image_url: string;
  created_at: string;
  uploader_name: string;
}

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export function GalleryManager({
  initialImages,
  events,
  canSubmit,
  canEdit,
  canDelete,
  pagination,
}: {
  initialImages: GalleryImage[];
  events: { id: string; title: string }[];
  canSubmit: boolean;
  canEdit: boolean;
  canDelete: boolean;
  pagination: { page: number; pageSize: number; total: number };
}) {
  const [uploading, setUploading] = useState(false);
  const [previewImage, setPreviewImage] = useState<GalleryImage | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const router = useRouter();

  function openPreview(image: GalleryImage) {
    setPreviewFailed(false);
    setPreviewImage(image);
  }

  function movePreview(offset: number) {
    if (!previewImage || initialImages.length < 2) return;
    const index = initialImages.findIndex((image) => image.id === previewImage.id);
    setPreviewFailed(false);
    setPreviewImage(initialImages[(index + offset + initialImages.length) % initialImages.length]);
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("Only JPEG, PNG, WebP, and GIF images are allowed.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size must be under 10 MB.");
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() ?? "jpg";
      const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const path = `gallery/${uniqueName}`;

      const { error: uploadError } = await supabase.storage
        .from("community-media")
        .upload(path, file, { cacheControl: "3600", upsert: false });

      if (uploadError) {
        toast.error(uploadError.message);
        return;
      }

      const result = await uploadGalleryImage(path);
      if (result?.error) toast.error(result.error);
      else {
        toast.success("Image uploaded as a draft. Publish it to show it on the website.");
        router.refresh();
      }
    } catch {
      toast.error("Upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-4">
      {canSubmit && <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-brand-border bg-brand-surface/30 px-4 py-8 text-sm text-brand-muted transition-colors hover:border-brand-cyan/30 hover:text-brand-text">
        {uploading ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <Upload className="h-5 w-5" />
        )}
        {uploading ? "Uploading..." : "Click to upload a gallery image"}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleUpload}
          disabled={uploading}
        />
      </label>}

      {initialImages.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {initialImages.map((img) => (
            <GalleryCard key={img.id} image={img} events={events} canEdit={canEdit} canDelete={canDelete} onPreview={() => openPreview(img)} />
          ))}
        </div>
      )}
      <TablePagination basePath="/gallery" page={pagination.page} pageSize={pagination.pageSize} total={pagination.total} />

      <Dialog open={!!previewImage} onOpenChange={(open) => { if (!open) setPreviewImage(null); }}>
        <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto">
          {previewImage && <>
            <DialogHeader>
              <DialogTitle>{previewImage.caption || previewImage.alt_text || "Gallery image"}</DialogTitle>
              <DialogDescription>
                {[events.find((event) => event.id === previewImage.event_id)?.title, previewImage.category, previewImage.status].filter(Boolean).join(" · ")}
              </DialogDescription>
            </DialogHeader>
            <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-lg bg-brand-bg">
              {previewFailed ? <div className="flex flex-col items-center gap-2 py-12 text-sm text-brand-muted"><ImageOff className="h-8 w-8" />This image could not be loaded.</div> : <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewImage.image_url} alt={previewImage.alt_text || previewImage.caption || "Gallery image"} onError={() => setPreviewFailed(true)} className="max-h-[68vh] w-full object-contain" />
              </>}
            </div>
            <div className="flex items-center justify-between gap-3">
              <Button variant="outline" size="sm" onClick={() => movePreview(-1)} disabled={initialImages.length < 2} aria-label="Previous image"><ChevronLeft className="h-4 w-4" />Previous</Button>
              <span className="text-center text-xs text-brand-muted">{previewImage.alt_text || "No alt text"}{previewImage.caption ? ` · ${previewImage.caption}` : ""}</span>
              <Button variant="outline" size="sm" onClick={() => movePreview(1)} disabled={initialImages.length < 2} aria-label="Next image">Next<ChevronRight className="h-4 w-4" /></Button>
            </div>
            <p className="text-xs text-brand-muted">Uploaded by {previewImage.uploader_name} on {new Date(previewImage.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
            <Button variant="link" asChild className="w-fit px-0"><a href={previewImage.image_url} target="_blank" rel="noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Open original image</a></Button>
          </>}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function GalleryCard({
  image,
  events,
  canEdit,
  canDelete,
  onPreview,
}: {
  image: GalleryImage;
  events: { id: string; title: string }[];
  canEdit: boolean;
  canDelete: boolean;
  onPreview: () => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const [saving, startSaving] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [imageState, setImageState] = useState<"loading" | "loaded" | "error">("loading");
  const router = useRouter();

  return (
    <Card>
      <CardContent className="space-y-3 p-3">
        <button type="button" onClick={onPreview} className="group relative block w-full overflow-hidden rounded-lg border border-brand-border bg-brand-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan" aria-label={`Preview ${image.caption || image.alt_text || "gallery image"}`}>
          {imageState === "loading" && <div className="absolute inset-0 animate-pulse bg-brand-surface" aria-hidden="true" />}
          {imageState === "error" ? <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 text-brand-muted"><ImageOff className="h-7 w-7" /><span className="text-xs">Image preview unavailable</span></div> : <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image.image_url} alt={image.alt_text || image.caption || "Gallery image"} loading="lazy" decoding="async" onLoad={(event) => { setImageState("loaded"); const img = event.currentTarget; img.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`; }} onError={() => setImageState("error")} className="block max-h-[360px] w-full object-contain transition-transform duration-200 group-hover:scale-[1.02]" style={{ aspectRatio: "4 / 3" }} />
          </>}
          {imageState === "loaded" && <span className="absolute bottom-2 right-2 rounded-md bg-brand-bg/80 p-2 text-brand-text opacity-0 backdrop-blur transition-opacity group-hover:opacity-100"><Eye className="h-4 w-4" /></span>}
        </button>
        <div className="flex items-center justify-between">
          <Badge
            variant={image.status === "published" ? "published" : "draft"}
          >
            {image.status}
          </Badge>
          {canDelete && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-brand-muted hover:text-brand-error"
              onClick={() => setConfirmDelete(true)}
              disabled={deleting}
            >
              {deleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              <span className="sr-only">Delete image</span>
            </Button>
          )}
        </div>

        <p className="truncate text-sm font-medium text-brand-text">{image.caption || "Untitled image"}</p>
        <p className="truncate text-xs text-brand-muted">{events.find((event) => event.id === image.event_id)?.title ?? "No event linked"} · {image.category}</p>

        {canEdit && <form
          className="space-y-2"
          action={(formData: FormData) => startSaving(async () => {
            const result = await updateGalleryImage(image.id, formData);
            if (result?.error) toast.error(result.error);
            else {
              toast.success("Gallery image updated");
              router.refresh();
            }
          })}
        >
          <div className="space-y-1">
            <Label htmlFor={`alt-${image.id}`} className="text-xs">
              Alt text
            </Label>
            <Input
              id={`alt-${image.id}`}
              name="alt_text"
              defaultValue={image.alt_text ?? ""}
              placeholder="Describe the image"
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`caption-${image.id}`} className="text-xs">
              Caption
            </Label>
            <Input
              id={`caption-${image.id}`}
              name="caption"
              defaultValue={image.caption ?? ""}
              placeholder="Optional caption"
              className="h-8 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-xs">Status</Label>
              <Select name="status" defaultValue={image.status}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Event</Label>
              <Select name="event_id" defaultValue={image.event_id ?? ""}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="No event" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">No event</SelectItem>
                  {events.map((ev) => (
                    <SelectItem key={ev.id} value={ev.id}>
                      {ev.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button
            type="submit"
            variant="default"
            className="h-9 w-full font-semibold shadow-sm"
            disabled={saving}
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? "Saving changes…" : "Save changes"}
          </Button>
        </form>}
      </CardContent>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete image?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the image from the gallery. This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-brand-error hover:bg-brand-error/90"
              onClick={async () => {
                setDeleting(true);
                const result = await deleteGalleryImage(image.id);
                if (result?.error) {
                  toast.error(result.error);
                  setDeleting(false);
                  setConfirmDelete(false);
                } else {
                  toast.success("Gallery image deleted");
                  setConfirmDelete(false);
                  router.refresh();
                }
              }}
            >
              {deleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
