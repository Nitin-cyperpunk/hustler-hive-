const PRODUCTION_ADMIN_URL = "https://hustlers-hive-admin.vercel.app";

export function getAdminUrl(): string {
  const configured = process.env.NEXT_PUBLIC_ADMIN_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");

  if (process.env.VERCEL_ENV === "production") return PRODUCTION_ADMIN_URL;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3001";
}

export function safeInternalPath(path: string | null): string {
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return "/";
  return path;
}
