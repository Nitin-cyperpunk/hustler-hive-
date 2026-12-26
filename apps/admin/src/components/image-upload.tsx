"use client";

import { useState, useRef } from "react";
import { toast } from "sonner";
import { Upload, X, Loader2, ImageIcon } from "lucide-react";
import { createClient } from "@hustlers-hive/shared/supabase/client";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

export function ImageUpload({
  folder,
  currentPath,
  onUpload,
}: {
  folder: string;
  currentPath?: string;
  onUpload: (path: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("Only JPEG, PNG, WebP, and GIF images are allowed.");
      return;
    }

    if (file.size > MAX_SIZE) {
      toast.error("File size must be under 10 MB.");
      return;
    }

    setPreview(URL.createObjectURL(file));
    setUploading(true);

    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() ?? "jpg";
      const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const path = `${folder}/${uniqueName}`;

      const { error: uploadError } = await supabase.storage
        .from("community-media")
        .upload(path, file, { cacheControl: "3600", upsert: false });

      if (uploadError) {
        toast.error(uploadError.message);
        setPreview(null);
        return;
      }

      toast.success("Image uploaded");
      onUpload(path);
    } catch {
      toast.error("Upload failed. Please try again.");
      setPreview(null);
    } finally {
      setUploading(false);
    }
  }

  function handleRemove() {
    onUpload("");
    setPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  const displayPath = currentPath || preview;

  return (
    <div>
      {displayPath ? (
        <div className="relative inline-block">
          <div className="h-32 w-48 overflow-hidden rounded-lg border border-brand-border bg-brand-surface">
            {preview ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preview}
                  alt="Upload preview"
                  className="h-full w-full object-cover"
                />
              </>
            ) : (
              <div className="flex h-full items-center justify-center">
                <ImageIcon className="h-8 w-8 text-brand-muted" />
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleRemove}
            className="absolute -right-2 -top-2 rounded-full bg-brand-error p-1 text-white hover:bg-brand-error/80"
          >
            <X className="h-3 w-3" />
          </button>
          {currentPath && (
            <p className="mt-1 max-w-[12rem] truncate text-xs text-brand-muted">
              {currentPath}
            </p>
          )}
        </div>
      ) : (
        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-brand-border bg-brand-bg px-4 py-6 text-sm text-brand-muted transition-colors hover:border-brand-cyan/30 hover:text-brand-text">
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Upload className="h-5 w-5" />
          )}
          {uploading ? "Uploading…" : "Click to upload image"}
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={handleFile}
            disabled={uploading}
          />
        </label>
      )}
    </div>
  );
}
