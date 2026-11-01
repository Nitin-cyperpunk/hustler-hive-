"use server";

import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { writeAuditLog } from "@/lib/audit";

export async function completeOnboarding(formData: FormData) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated." };
  }

  const password = (formData.get("password") as string)?.trim();
  const confirmPassword = (formData.get("confirm_password") as string)?.trim();
  const fullName = (formData.get("full_name") as string)?.trim();
  const college = (formData.get("college") as string)?.trim() || null;
  const branch = (formData.get("branch") as string)?.trim() || null;
  const gradYearStr = formData.get("graduation_year") as string;
  const graduationYear = gradYearStr ? parseInt(gradYearStr, 10) : null;
  const skills = (formData.get("skills") as string)
    ?.split(",")
    .map((s) => s.trim())
    .filter(Boolean) ?? [];

  if (!fullName) {
    return { error: "Full name is required." };
  }

  if (!password || password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  if (password !== confirmPassword) {
    return { error: "Passwords do not match." };
  }

  const { error: pwError } = await supabase.auth.updateUser({
    password,
  });

  if (pwError) {
    return { error: `Failed to set password: ${pwError.message}` };
  }

  const adminClient = createServiceRoleClient();

  const { error: profileError } = await adminClient.from("profiles").upsert({
    user_id: user.id,
    full_name: fullName,
    college,
    branch,
    graduation_year: graduationYear,
    skills,
  });

  if (profileError) {
    return { error: `Failed to save profile: ${profileError.message}` };
  }

  const { error: statusError } = await adminClient
    .from("admin_users")
    .update({ status: "active" })
    .eq("user_id", user.id)
    .eq("status", "invited");

  if (statusError) {
    return { error: `Failed to activate account: ${statusError.message}` };
  }

  await adminClient
    .from("invitations")
    .update({ status: "accepted" })
    .eq("accepted_by", user.id)
    .eq("status", "pending");

  await writeAuditLog(user.id, {
    action: "invitation.accepted",
    targetType: "user",
    targetId: user.id,
    metadata: { full_name: fullName },
  });

  redirect("/");
}
