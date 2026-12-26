const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://fpfdiwvglralkjenbvjx.supabase.co";

export function storageUrl(bucket: string, path: string): string {
  if (/^https?:\/\//i.test(path)) return path;

  const normalizedPath = path
    .replace(/^\/+/, "")
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `${SUPABASE_URL}/storage/v1/object/public/${encodeURIComponent(bucket)}/${normalizedPath}`;
}

export function eventCoverUrl(path: string | null): string | null {
  if (!path) return null;
  return storageUrl("community-media", path);
}
