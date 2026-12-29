const PRODUCTION_ADMIN_URL = "https://hustler-hive-admin.vercel.app";

export function getAdminUrl(): string {
  // Keep production auth links on the one configured, deployed admin hostname.
  // An old Vercel environment override can otherwise send users to a dead alias.
  if (process.env.VERCEL_ENV === "production") return PRODUCTION_ADMIN_URL;

  const configured = process.env.NEXT_PUBLIC_ADMIN_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");

  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3001";
}

export function safeInternalPath(path: string | null): string {
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return "/";
  return path;
}
