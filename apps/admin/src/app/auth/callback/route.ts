import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@hustlers-hive/shared";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { safeInternalPath } from "@/lib/urls";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const next = safeInternalPath(searchParams.get("next"));
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !supabaseKey) return NextResponse.redirect(new URL("/login?error=auth_config", origin));

  const response = NextResponse.redirect(new URL(next, origin));
  const supabase = createServerClient<Database>(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });

  let authError: { message: string } | null = null;
  if (code) {
    ({ error: authError } = await supabase.auth.exchangeCodeForSession(code));
  } else if (tokenHash && type === "invite") {
    ({ error: authError } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "invite" }));
  } else if (tokenHash && type === "recovery") {
    ({ error: authError } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" }));
  } else {
    return NextResponse.redirect(new URL("/login?error=invalid_invitation_link", origin));
  }

  if (authError) return NextResponse.redirect(new URL("/login?error=invitation_expired", origin));

  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !user.email) return NextResponse.redirect(new URL("/login?error=callback_failed", origin));

  if (next === "/reset-password") {
    response.headers.set("Location", new URL("/reset-password", origin).toString());
    return response;
  }

  const adminClient = createServiceRoleClient();
  const { data: invitation } = await adminClient
    .from("invitations")
    .select("id, email, status, expires_at, accepted_by")
    .eq("accepted_by", user.id)
    .maybeSingle();

  if (!invitation || invitation.email.toLowerCase() !== user.email.toLowerCase() || invitation.status !== "pending" || new Date(invitation.expires_at).getTime() <= Date.now()) {
    return NextResponse.redirect(new URL("/login?error=invitation_unavailable", origin));
  }

  const { error: linkError } = await adminClient
    .from("invitations")
    .update({ activation_started_at: new Date().toISOString() })
    .eq("id", invitation.id)
    .eq("status", "pending");
  if (linkError) return NextResponse.redirect(new URL("/login?error=invitation_unavailable", origin));

  const { data: membership } = await adminClient
    .from("admin_users")
    .select("status")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!membership || membership.status !== "invited") return NextResponse.redirect(new URL("/login?error=invitation_unavailable", origin));

  // Change only the redirect destination so the response keeps Supabase's
  // session cookies written during code exchange or invite-token verification.
  response.headers.set("Location", new URL("/onboarding", origin).toString());
  return response;
}
