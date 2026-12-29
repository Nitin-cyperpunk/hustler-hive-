"use server";

import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { writeAuditLog } from "@/lib/audit";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { getAdminUrl } from "@/lib/urls";

export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email) return { error: "Enter your account email." };
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${getAdminUrl()}/auth/callback?next=/reset-password`,
  });
  if (error) {
    const message = error.message.toLowerCase();
    console.error("Supabase password recovery request failed", {
      code: error.code,
      status: error.status,
      message: error.message,
    });
    if (message.includes("redirect") || message.includes("allow list") || message.includes("allowlist")) {
      return { error: "Supabase rejected the recovery callback URL. Add the admin app callback URL under Authentication → URL Configuration → Redirect URLs, then try again." };
    }
    if (message.includes("rate limit") || message.includes("too many")) {
      return { error: "Too many recovery emails were requested. Wait a few minutes before trying again." };
    }
    if (message.includes("smtp") || message.includes("email") || message.includes("sending")) {
      return { error: "Supabase Auth could not deliver the recovery email. Check Authentication → SMTP Settings, the recovery email template, and your provider’s sender/domain verification." };
    }
    return { error: `Supabase Auth could not start password recovery (${error.code ?? error.status ?? "request failed"}). Check the Supabase Auth logs for details.` };
  }
  return { success: true };
}

export async function setNewPassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirm_password") ?? "");
  if (password.length < 12) return { error: "Use at least 12 characters for your new password." };
  if (password !== confirmation) return { error: "The passwords do not match." };
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Your recovery session expired. Request a new password reset email." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: `Password update failed: ${error.message}` };
  await supabase.auth.signOut({ scope: "global" });
  redirect("/login?password_reset=success");
}

export async function getInviteActivationState() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) return { invited: false };

  const adminClient = createServiceRoleClient();
  const { data: membership } = await adminClient
    .from("admin_users")
    .select("status")
    .eq("user_id", user.id)
    .maybeSingle();
  if (membership?.status !== "invited") return { invited: false };

  const { data: invitation } = await adminClient
    .from("invitations")
    .select("id, email, status, expires_at")
    .eq("accepted_by", user.id)
    .maybeSingle();
  if (!invitation || invitation.email.toLowerCase() !== user.email.toLowerCase() || invitation.status !== "pending" || new Date(invitation.expires_at).getTime() <= Date.now()) {
    return { invited: false, error: "This invitation has expired or was revoked. Ask an administrator to send a new invitation." };
  }
  return { invited: true };
}

export async function login(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: "Invalid email or password." };
  }

  // Verify user is an authorized organizer
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Authentication failed." };
  }

  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("role, status")
    .eq("user_id", user.id)
    .single();

  if (!adminUser) {
    await supabase.auth.signOut();
    return { error: "You are not authorized to access this dashboard." };
  }

  if (adminUser.status === "deactivated") {
    await supabase.auth.signOut();
    return { error: "Your account has been deactivated. Contact a Super Admin." };
  }

  await writeAuditLog(user.id, {
    action: "auth.login",
    metadata: { role: adminUser.role },
  });

  redirect("/");
}

export async function signOut() {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  redirect("/login");
}
