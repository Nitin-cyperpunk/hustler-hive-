"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";

export async function uploadGalleryImage(storagePath: string) {
  const session = await requirePermission("gallery.submit");
  if (!/^gallery\/[a-zA-Z0-9._-]+$/.test(storagePath)) return { error: "Invalid gallery storage path." };
  const supabase = await createServerSupabaseClient();

  const { error } = await supabase.from("gallery_images").insert({
    storage_path: storagePath,
    created_by: session.userId,
    status: "draft",
  });

  if (error) return { error: error.message };

  await writeAuditLog(session.userId, {
    action: "gallery.upload",
    targetType: "gallery_image",
    metadata: { storage_path: storagePath },
  });

  revalidatePath("/gallery");
}

export async function updateGalleryImage(id: string, formData: FormData) {
  const session = await requirePermission("gallery.publish");
  const supabase = await createServerSupabaseClient();

  const altText = (formData.get("alt_text") as string)?.trim() || null;
  const caption = (formData.get("caption") as string)?.trim() || null;
  const status = ((formData.get("status") as string) || "draft") as "draft" | "published";
  const eventId = (formData.get("event_id") as string) || null;
  if (status !== "draft" && status !== "published") return { error: "Invalid gallery status." };

  const { error } = await supabase
    .from("gallery_images")
    .update({ alt_text: altText, caption, status, event_id: eventId })
    .eq("id", id);

  if (error) return { error: error.message };

  await writeAuditLog(session.userId, {
    action: "gallery.update",
    targetType: "gallery_image",
    targetId: id,
    metadata: { status },
  });

  revalidatePath("/gallery");
}

export async function deleteGalleryImage(id: string) {
  const session = await requirePermission("gallery.delete");
  const supabase = await createServerSupabaseClient();

  const { data: image, error: lookupError } = await supabase
    .from("gallery_images").select("storage_path").eq("id", id).maybeSingle();
  if (lookupError) return { error: lookupError.message };
  if (!image) return { error: "Gallery image not found." };

  const { error: storageError } = await supabase.storage
    .from("community-media").remove([image.storage_path]);
  if (storageError) return { error: `Could not remove the image file: ${storageError.message}` };

  const { error } = await supabase.from("gallery_images").delete().eq("id", id);

  if (error) return { error: error.message };

  await writeAuditLog(session.userId, {
    action: "gallery.delete",
    targetType: "gallery_image",
    targetId: id,
  });

  revalidatePath("/gallery");
}
